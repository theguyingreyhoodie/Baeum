#!/usr/bin/env python3
"""Baeum local server.

Serves the study app from ./web, keeps your progress in ./userdata/progress.json (with a daily
backup), and turns Korean text into audio with the Mac's own Korean voices, cached in ./cache/tts:
Yuna (Premium) and Siri Voice 1 through tools/voices.swift (Apple's speech API, run by the `swift`
tool), and `say` for the other voices and as the fallback. Standard library only; Python 3.9 or newer.

    python3 server.py            # http://localhost:4747
    python3 server.py --lan      # also reachable from an iPad on the same Wi-Fi (for writing practice)
"""

import argparse
import hashlib
import json
import mimetypes
import os
import re
import select
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
from datetime import date
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

ROOT = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(ROOT, "web")
USERDATA = os.environ.get("BAEUM_DATA") or os.path.join(ROOT, "userdata")  # BAEUM_DATA: a separate folder (tests)
BACKUPS = os.path.join(USERDATA, "backups")
CACHE = os.path.join(ROOT, "cache", "tts")
PROGRESS = os.path.join(USERDATA, "progress.json")
VERSION = "1.0.0"
MAX_TEXT = 600
MAX_PROGRESS_BYTES = 20 * 1024 * 1024

mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("audio/mp4", ".m4a")
mimetypes.add_type("image/svg+xml", ".svg")

_locks = {}
_locks_guard = threading.Lock()
_progress_lock = threading.Lock()
_voices = {"ready": False, "list": [], "roles": {"woman": None, "man": None}}
# Korean voices macOS ships (the novelty ones are left out of the picker by the app)
GENDER = {"Yuna": "f", "Flo": "f", "Sandy": "f", "Shelley": "f", "Grandma": "f", "Jian": "m", "Minsu": "m", "Suhyun": "f",
          "Eddy": "m", "Reed": "m", "Rocko": "m", "Grandpa": "m"}


SWIFT_HELPER = os.path.join(ROOT, "tools", "voices.swift")
# Speed is set in `say`'s words a minute (normal speech is about 170). Apple's speech API takes a rate
# from 0 to 1 that is far from linear: slow below 0.5, quick above it. These points give the same
# sentence lengths as `say` for Yuna (Premium) and Siri Voice 1 (measured December 2026).
AV_RATE = [(80, 0.25), (100, 0.31), (120, 0.38), (145, 0.44), (170, 0.5), (195, 0.516), (220, 0.534), (300, 0.58)]


# Slow (the Slow buttons): about 1.5 times as long as the normal reading, at any speed setting. The
# voices stay natural down to the API's lowest rates; `say` voices are slowed by their words a minute.
SLOW_AV_STEP = 0.4
SLOW_SAY = 0.55


def av_rate(wpm):
    if wpm <= AV_RATE[0][0]:
        return AV_RATE[0][1]
    for (x0, y0), (x1, y1) in zip(AV_RATE, AV_RATE[1:]):
        if wpm <= x1:
            return round(y0 + (y1 - y0) * (wpm - x0) / (x1 - x0), 3)
    return AV_RATE[-1][1]


class SwiftVoices:
    """tools/voices.swift, run by Apple's `swift` tool: Apple's speech API, which can use the Siri
    voices that `say` cannot (macOS shows them only to Apple-signed programs, so the script is not
    compiled into a binary of our own). One process runs for the life of the server and takes one
    request at a time."""

    def __init__(self):
        self.proc = None
        self.lock = threading.Lock()
        self.voices = []

    @staticmethod
    def usable():
        # /usr/bin/swift offers to install the developer tools when they are missing: check first
        if not os.path.exists(SWIFT_HELPER) or not shutil.which("swift"):
            return False
        try:
            return subprocess.run(["xcode-select", "-p"], capture_output=True, timeout=10).returncode == 0
        except Exception:
            return False

    def _read(self, timeout):
        ready, _, _ = select.select([self.proc.stdout], [], [], timeout)
        line = self.proc.stdout.readline() if ready else ""
        return json.loads(line) if line.strip() else None

    def _stop(self):
        if self.proc is not None:
            try:
                self.proc.kill()
                self.proc.wait(timeout=5)
            except Exception:
                pass
        self.proc = None

    def _start(self):
        self.proc = subprocess.Popen(["swift", SWIFT_HELPER, "serve"], cwd=ROOT, stdin=subprocess.PIPE,
                                     stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                                     text=True, encoding="utf-8", bufsize=1)
        hello = self._read(180)  # the first run compiles the script
        if not hello or not hello.get("ready"):
            self._stop()
            raise RuntimeError("the speech helper did not start")
        self.voices = hello.get("voices") or []

    def start(self):
        """Starts the helper if it can run here; returns the Korean voices it sees."""
        with self.lock:
            if self.proc is None and self.usable():
                self._start()
            return self.voices

    def render(self, voice_id, rate, text, out):
        with self.lock:
            if self.proc is None or self.proc.poll() is not None:
                self._start()
            try:
                self.proc.stdin.write(json.dumps({"voice": voice_id, "rate": rate, "text": text, "out": out}) + "\n")
                self.proc.stdin.flush()
                res = self._read(60)
            except (OSError, ValueError):
                res = None
            if res is None:
                self._stop()  # restarted on the next request
                raise RuntimeError("the speech helper did not answer")
            if not res.get("ok"):
                raise RuntimeError(res.get("error") or "the speech helper failed")


SWIFT = SwiftVoices()


def _lock_for(key):
    with _locks_guard:
        if key not in _locks:
            _locks[key] = threading.Lock()
        return _locks[key]


def have_say():
    return shutil.which("say") is not None


def probe_voices():
    """Find Korean voices that really produce audio (some listed voices are not downloaded)."""
    found = []
    if not have_say():
        _voices.update(ready=True, list=[])
        return
    try:
        out = subprocess.run(["say", "-v", "?"], capture_output=True, text=True, timeout=20).stdout
    except Exception:
        out = ""
    names = []
    for line in out.splitlines():
        if "ko_KR" not in line:
            continue
        m = re.match(r"^(.*?)\s{2,}ko_KR", line) or re.match(r"^(\S.*?)\s+ko_KR", line)
        if m and m.group(1).strip() not in names:
            names.append(m.group(1).strip())
    tmpdir = tempfile.mkdtemp(prefix="baeum-voice-")
    try:
        for name in names:
            path = os.path.join(tmpdir, "probe.aiff")
            try:
                subprocess.run(["say", "-v", name, "-o", path, "안녕하세요"], capture_output=True, timeout=20)
                size = os.path.getsize(path) if os.path.exists(path) else 0
            except Exception:
                size = 0
            if size > 20000:  # an empty render is about 4 KB
                base = name.split(" (")[0].strip() or name
                quality = "Premium" if "(Premium)" in name else "Enhanced" if "(Enhanced)" in name else ""
                label = "{} ({})".format(base, quality) if quality else base
                if any(v["label"] == label for v in found):
                    continue
                found.append({"name": name, "label": label, "base": base, "quality": quality,
                              "gender": GENDER.get(base, ""), "engine": "say", "natural": bool(quality)})
            if os.path.exists(path):
                os.remove(path)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)
    # The natural voices through the helper: Premium and Enhanced downloads, and the Siri voices.
    # Each replaces its `say` twin, which stays as the fallback if the helper fails.
    try:
        helper = SWIFT.start()
    except Exception as e:
        print("Speech helper unavailable, using say only: {}".format(e))
        helper = []
    for v in helper:
        siri = bool(v.get("siri"))
        if not str(v.get("language", "")).startswith("ko") or (not siri and int(v.get("quality") or 0) < 2):
            continue
        base = "Siri" if siri else v["name"].split(" (")[0]
        quality = "Siri" if siri else ("Premium" if int(v["quality"]) >= 3 else "Enhanced")
        label = "Siri {}".format(v["name"]) if siri else "{} ({})".format(base, quality)
        twin = next((x for x in found if x["label"] == label), None)
        if twin:
            found.remove(twin)
        found.append({"name": v["id"], "label": label, "base": base, "quality": quality,
                      "gender": v.get("gender") or GENDER.get(base, ""), "engine": "swift",
                      "say": twin["name"] if twin else None, "natural": True})
    # Natural voices first, then Yuna before the rest, and her best download first.
    rank = {"Premium": 0, "Enhanced": 1, "Siri": 2, "": 3}
    found.sort(key=lambda v: (0 if v["natural"] else 1, 0 if v["base"] == "Yuna" else 1, rank[v["quality"]], v["label"]))
    _voices.update(ready=True, list=found, roles=pick_roles(found))


def pick_roles(voices):
    """Who reads what: the woman (and, by default, single words and sentences) and the man in dialogues.
    The man is a natural male voice; failing that, the woman lowered (None) if she is natural; and on a
    Mac with neither, an older male voice."""
    women = [v for v in voices if v["gender"] == "f"]
    woman = next((v for v in women if v["natural"] and v["base"] == "Yuna"), None) \
        or next((v for v in women if v["natural"]), None) \
        or next((v for v in voices if v["base"] == "Yuna"), None) or (voices[0] if voices else None)
    man = next((v for v in voices if v["gender"] == "m" and v["natural"]), None)
    if man is None and not (woman and woman["natural"]):
        man = next((v for n in ("Reed", "Eddy") for v in voices if v["base"] == n), None)
    return {"woman": woman["name"] if woman else None, "man": man["name"] if man else None}


def find_voice(name):
    """The listed voice with this name; anything else (such as plain "Yuna") gets the woman's voice."""
    voices = _voices["list"]
    by_name = {v["name"]: v for v in voices}
    if name in by_name:
        return by_name[name]
    woman = _voices["roles"].get("woman")
    if woman in by_name:
        return by_name[woman]
    return voices[0] if voices else {"name": "Yuna", "engine": "say"}


def say_to(name, rate, text, out):
    fd, txt = tempfile.mkstemp(suffix=".txt", prefix="baeum-")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(text)
        cmd = ["say", "-v", name, "-r", str(rate), "-f", txt, "-o", out, "--file-format=m4af", "--data-format=aac"]
        res = subprocess.run(cmd, capture_output=True, timeout=60)
        if res.returncode != 0 or not os.path.exists(out) or os.path.getsize(out) == 0:
            raise RuntimeError("say failed: " + res.stderr.decode("utf-8", "replace")[:200])
    finally:
        os.remove(txt)


def render_to(voice, rate, text, out, slow=False):
    say_rate = max(80, round(rate * SLOW_SAY)) if slow else rate
    if voice.get("engine") == "swift":
        try:
            r = av_rate(rate)
            SWIFT.render(voice["name"], max(0.05, round(r - SLOW_AV_STEP, 3)) if slow else r, text, out)
            if os.path.exists(out) and os.path.getsize(out) > 0:
                return
            raise RuntimeError("the speech helper wrote no audio")
        except Exception as e:
            if not voice.get("say"):
                raise
            print("{} through the helper failed ({}); using say".format(voice["label"], e))
            return say_to(voice["say"], say_rate, text, out)
    say_to(voice["name"], say_rate, text, out)


def tts_file(text, voice, rate, slow=False):
    key = hashlib.sha1("{}|{}|{}{}".format(voice["name"], rate, text, "|slow" if slow else "").encode("utf-8")).hexdigest()
    path = os.path.join(CACHE, key[:2], key + ".m4a")
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return path
    with _lock_for(key):
        if os.path.exists(path) and os.path.getsize(path) > 0:
            return path
        os.makedirs(os.path.dirname(path), exist_ok=True)
        tmp_out = path + ".part.m4a"  # the helper picks the file type from the .m4a ending
        try:
            render_to(voice, rate, text, tmp_out, slow)
            os.replace(tmp_out, path)
        finally:
            if os.path.exists(tmp_out):
                os.remove(tmp_out)
    return path


def read_progress():
    if not os.path.exists(PROGRESS):
        return None
    with open(PROGRESS, "r", encoding="utf-8") as f:
        return json.load(f)


def write_progress(data):
    os.makedirs(USERDATA, exist_ok=True)
    os.makedirs(BACKUPS, exist_ok=True)
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    with _progress_lock:
        fd, tmp = tempfile.mkstemp(dir=USERDATA, prefix=".progress-", suffix=".json")
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(payload)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, PROGRESS)
        # one backup per day, the last 21 kept
        backup = os.path.join(BACKUPS, "progress-{}.json".format(date.today().isoformat()))
        shutil.copyfile(PROGRESS, backup)
        olds = sorted(n for n in os.listdir(BACKUPS) if n.startswith("progress-"))
        for name in olds[:-21]:
            os.remove(os.path.join(BACKUPS, name))


class Handler(SimpleHTTPRequestHandler):
    server_version = "Baeum/" + VERSION

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=WEB, **kwargs)

    def log_message(self, fmt, *args):
        if os.environ.get("BAEUM_LOG"):
            sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    def end_headers(self):
        path = urlparse(self.path).path
        if not path.startswith("/api/"):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def _json(self, obj, status=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urlparse(self.path)
        if url.path == "/api/health":
            return self._json({"ok": True, "version": VERSION, "say": have_say(), "voicesReady": _voices["ready"]})
        if url.path == "/api/voices":
            return self._json({"ready": _voices["ready"], "voices": _voices["list"], "roles": _voices["roles"]})
        if url.path == "/api/progress":
            try:
                return self._json({"progress": read_progress()})
            except Exception as e:
                return self._json({"error": "Could not read progress: {}".format(e)}, 500)
        if url.path == "/api/tts":
            return self._tts(parse_qs(url.query))
        if url.path.startswith("/api/"):
            return self._json({"error": "Not found"}, 404)
        return super().do_GET()

    def do_PUT(self):
        url = urlparse(self.path)
        if url.path != "/api/progress":
            return self._json({"error": "Not found"}, 404)
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > MAX_PROGRESS_BYTES:
            return self._json({"error": "Bad size"}, 400)
        try:
            data = json.loads(self.rfile.read(length).decode("utf-8"))
            if not isinstance(data, dict):
                raise ValueError("progress must be an object")
            write_progress(data)
        except Exception as e:
            return self._json({"error": "Could not save: {}".format(e)}, 400)
        return self._json({"ok": True, "savedAt": int(time.time() * 1000)})

    def _tts(self, q):
        text = (q.get("text") or [""])[0].strip()
        voice = (q.get("voice") or ["Yuna"])[0]
        try:
            rate = int((q.get("rate") or ["175"])[0])
        except ValueError:
            rate = 175
        rate = max(80, min(300, rate))
        slow = (q.get("slow") or ["0"])[0] == "1"
        if not text or len(text) > MAX_TEXT:
            return self._json({"error": "Text must be 1-{} characters".format(MAX_TEXT)}, 400)
        if not have_say():
            return self._json({"error": "No macOS speech on this machine"}, 501)
        try:
            path = tts_file(text, find_voice(voice), rate, slow)
        except Exception as e:
            return self._json({"error": str(e)}, 500)
        with open(path, "rb") as f:
            body = f.read()
        self.send_response(200)
        self.send_header("Content-Type", "audio/mp4")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "public, max-age=31536000, immutable")
        self.end_headers()
        self.wfile.write(body)


def lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return None


def main():
    ap = argparse.ArgumentParser(description="Baeum — Korean study app (local server)")
    ap.add_argument("--port", type=int, default=int(os.environ.get("BAEUM_PORT", "4747")))
    ap.add_argument("--lan", action="store_true", help="listen on the local network too (iPad writing practice)")
    ap.add_argument("--open", action="store_true", help="open the app in the browser once the server is up")
    args = ap.parse_args()

    os.makedirs(CACHE, exist_ok=True)
    os.makedirs(USERDATA, exist_ok=True)
    threading.Thread(target=probe_voices, daemon=True).start()

    host = "0.0.0.0" if args.lan else "127.0.0.1"
    try:
        httpd = ThreadingHTTPServer((host, args.port), Handler)
    except OSError as e:
        print("Port {} is busy ({}). Is Baeum already running? Try http://localhost:{}".format(args.port, e, args.port))
        sys.exit(1)
    url = "http://localhost:{}".format(args.port)
    print("Baeum is running at {}".format(url))
    if args.lan:
        ip = lan_ip()
        if ip:
            print("On your iPad (same Wi-Fi): http://{}:{}  — speech recognition needs the Mac (localhost)".format(ip, args.port))
    print("Progress file: {}".format(PROGRESS))
    print("Stop with Ctrl+C.")
    if args.open:
        threading.Timer(0.6, lambda: subprocess.run(["open", url])).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
