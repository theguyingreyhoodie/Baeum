#!/usr/bin/env python3
"""Baeum local server.

Serves the study app from ./web, keeps your progress in ./userdata/progress.json (with a daily
backup), and turns Korean text into audio with the Mac's own Korean voice (`say`), cached in
./cache/tts. Standard library only; Python 3.9 or newer.

    python3 server.py            # http://localhost:4747
    python3 server.py --lan      # also reachable from an iPad on the same Wi-Fi (for writing practice)
"""

import argparse
import hashlib
import json
import mimetypes
import os
import re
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
_voices = {"ready": False, "list": []}
# Korean voices macOS ships (the novelty ones are left out of the picker by the app)
GENDER = {"Yuna": "f", "Flo": "f", "Sandy": "f", "Shelley": "f", "Grandma": "f", "Jian": "m", "Minsu": "m", "Suhyun": "f",
          "Eddy": "m", "Reed": "m", "Rocko": "m", "Grandpa": "m"}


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
                              "gender": GENDER.get(base, "")})
            if os.path.exists(path):
                os.remove(path)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)
    # Yuna first (the standard voice), and her best download first: Premium, then Enhanced, then compact.
    # A request for plain "Yuna" is served by the first entry.
    rank = {"Premium": 0, "Enhanced": 1, "": 2}
    found.sort(key=lambda v: (0 if v["base"] == "Yuna" else 1, rank[v["quality"]], v["label"]))
    _voices.update(ready=True, list=found)


def tts_file(text, voice, rate):
    key = hashlib.sha1("{}|{}|{}".format(voice, rate, text).encode("utf-8")).hexdigest()
    path = os.path.join(CACHE, key[:2], key + ".m4a")
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return path
    with _lock_for(key):
        if os.path.exists(path) and os.path.getsize(path) > 0:
            return path
        os.makedirs(os.path.dirname(path), exist_ok=True)
        fd, txt = tempfile.mkstemp(suffix=".txt", prefix="baeum-")
        tmp_out = path + ".part.m4a"
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as f:
                f.write(text)
            cmd = ["say", "-v", voice, "-r", str(rate), "-f", txt, "-o", tmp_out,
                   "--file-format=m4af", "--data-format=aac"]
            res = subprocess.run(cmd, capture_output=True, timeout=60)
            if res.returncode != 0 or not os.path.exists(tmp_out) or os.path.getsize(tmp_out) == 0:
                raise RuntimeError("say failed: " + res.stderr.decode("utf-8", "replace")[:200])
            os.replace(tmp_out, path)
        finally:
            os.remove(txt)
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
            return self._json({"ready": _voices["ready"], "voices": _voices["list"]})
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
        if not text or len(text) > MAX_TEXT:
            return self._json({"error": "Text must be 1-{} characters".format(MAX_TEXT)}, 400)
        if not have_say():
            return self._json({"error": "No macOS speech on this machine"}, 501)
        allowed = [v["name"] for v in _voices["list"]] or ["Yuna"]
        if voice not in allowed:
            voice = allowed[0]
        try:
            path = tts_file(text, voice, rate)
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
