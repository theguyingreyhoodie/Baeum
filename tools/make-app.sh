#!/bin/bash
# Build Baeum.app: a launcher that starts the local server in the background (if it is not already
# running) and opens the app in Chrome. The app can live anywhere; it remembers this folder.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/Baeum.app"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Baeum</string>
  <key>CFBundleDisplayName</key><string>Baeum</string>
  <key>CFBundleIdentifier</key><string>local.baeum.launcher</string>
  <key>CFBundleVersion</key><string>1.0</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleExecutable</key><string>Baeum</string>
  <key>CFBundleIconFile</key><string>Baeum</string>
  <key>LSUIElement</key><true/>
</dict></plist>
PLIST
cat > "$APP/Contents/MacOS/Baeum" <<LAUNCH
#!/bin/bash
ROOT="$ROOT"
URL="http://localhost:4747"
for p in /opt/homebrew/bin/python3.12 /opt/homebrew/bin/python3 /usr/local/bin/python3 /Library/Frameworks/Python.framework/Versions/Current/bin/python3 /usr/bin/python3; do
  if [ -x "\$p" ]; then PY="\$p"; break; fi
done
if ! lsof -iTCP:4747 -sTCP:LISTEN >/dev/null 2>&1; then
  mkdir -p "\$HOME/Library/Logs"
  cd "\$ROOT" && nohup "\$PY" -u "\$ROOT/server.py" >> "\$HOME/Library/Logs/Baeum.log" 2>&1 &
  for i in 1 2 3 4 5 6 7 8 9 10; do sleep 0.3; lsof -iTCP:4747 -sTCP:LISTEN >/dev/null 2>&1 && break; done
fi
open -a "Google Chrome" "\$URL" 2>/dev/null || open "\$URL"
LAUNCH
chmod +x "$APP/Contents/MacOS/Baeum"
# icon: the 배 mark, rendered from the SVG with Quick Look and converted to icns
TMP="$(mktemp -d)"
qlmanage -t -s 1024 -o "$TMP" "$ROOT/web/assets/mark.svg" >/dev/null 2>&1 || true
if [ -f "$TMP/mark.svg.png" ]; then
  ICONSET="$TMP/Baeum.iconset"; mkdir -p "$ICONSET"
  for s in 16 32 64 128 256 512; do
    sips -z $s $s "$TMP/mark.svg.png" --out "$ICONSET/icon_${s}x${s}.png" >/dev/null
    d=$((s*2)); sips -z $d $d "$TMP/mark.svg.png" --out "$ICONSET/icon_${s}x${s}@2x.png" >/dev/null
  done
  iconutil -c icns "$ICONSET" -o "$APP/Contents/Resources/Baeum.icns" || true
fi
rm -rf "$TMP"
codesign --force --sign - "$APP" >/dev/null 2>&1 || true
echo "Built $APP"
