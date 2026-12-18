#!/bin/bash
# Double-click to start Baeum and open it in the browser. Close this window to stop it.
cd "$(dirname "$0")"
for p in /opt/homebrew/bin/python3.12 /opt/homebrew/bin/python3 /usr/local/bin/python3 /Library/Frameworks/Python.framework/Versions/Current/bin/python3 /usr/bin/python3; do
  if [ -x "$p" ]; then PY="$p"; break; fi
done
if [ -z "$PY" ]; then echo "Python 3 was not found. Install it from python.org, then try again."; read -r; exit 1; fi
if lsof -iTCP:4747 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Baeum is already running."
  open -a "Google Chrome" "http://localhost:4747" 2>/dev/null || open "http://localhost:4747"
  exit 0
fi
( sleep 1; open -a "Google Chrome" "http://localhost:4747" 2>/dev/null || open "http://localhost:4747" ) &
exec "$PY" server.py
