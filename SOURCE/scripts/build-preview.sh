#!/usr/bin/env bash
# Builds the "early preview" downloads: one self-contained launcher per OS.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/dist/preview"
VER="0.3-preview"
rm -rf "$OUT" "$ROOT/launcher/game"
mkdir -p "$OUT" "$ROOT/launcher/game/vendor/three"
# game files embedded into the launcher
cp "$ROOT/index.html" "$ROOT/launcher/game/"
cp -r "$ROOT/src" "$ROOT/styles" "$ROOT/assets" "$ROOT/launcher/game/"
cp "$ROOT/vendor/three/three.module.js" "$ROOT/vendor/three/three.core.js" "$ROOT/vendor/three/LICENSE" "$ROOT/launcher/game/vendor/three/"

cd "$ROOT/launcher"
# Windows icon + version resource (linked automatically by go build)
cp "$ROOT/assets/icons/icon.ico" "$ROOT/launcher/icon.ico"
cat > "$ROOT/launcher/winres.rc" <<RC
1 ICON "icon.ico"
1 VERSIONINFO
FILEVERSION 0,3,0,0
PRODUCTVERSION 0,3,0,0
BEGIN
  BLOCK "StringFileInfo"
  BEGIN
    BLOCK "040904B0"
    BEGIN
      VALUE "FileDescription", "World of Zacusca"
      VALUE "ProductName", "World of Zacusca"
      VALUE "FileVersion", "$VER"
      VALUE "ProductVersion", "$VER"
      VALUE "OriginalFilename", "WorldOfZacusca.exe"
    END
  END
  BLOCK "VarFileInfo"
  BEGIN
    VALUE "Translation", 0x409, 1200
  END
END
RC
x86_64-w64-mingw32-windres --preprocessor=cpp --preprocessor-arg=-E --preprocessor-arg=-xc "$ROOT/launcher/winres.rc" -O coff -o "$ROOT/launcher/rsrc_windows_amd64.syso"
build() { CGO_ENABLED=0 GOOS=$1 GOARCH=$2 go build -trimpath -ldflags "-s -w" -o "$3" . ; }
build windows amd64 "$OUT/win/WorldOfZacusca.exe"
build linux amd64 "$OUT/linux-x86_64/world-of-zacusca"
build linux arm64 "$OUT/linux-arm64/world-of-zacusca"
build darwin amd64 "$OUT/mac/wz-amd64"
build darwin arm64 "$OUT/mac/wz-arm64"

# macOS: universal .app bundle, ad-hoc signed
APP="$OUT/mac/World of Zacusca.app"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
LIPO="$(command -v llvm-lipo || command -v llvm-lipo-18 || ls /usr/lib/llvm-*/bin/llvm-lipo | head -1)"
"$LIPO" -create "$OUT/mac/wz-amd64" "$OUT/mac/wz-arm64" -output "$APP/Contents/MacOS/WorldOfZacusca"
rm "$OUT/mac/wz-amd64" "$OUT/mac/wz-arm64"
chmod +x "$APP/Contents/MacOS/WorldOfZacusca"
ICONSET="$(mktemp -d)"
png2icns "$APP/Contents/Resources/AppIcon.icns" "$ROOT/assets/icons/icon-16.png" "$ROOT/assets/icons/icon-32.png" "$ROOT/assets/icons/icon-128.png" "$ROOT/assets/icons/icon-256.png" "$ROOT/assets/icons/icon-512.png" >/dev/null
rm -rf "$ICONSET"
cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>World of Zacusca</string>
  <key>CFBundleDisplayName</key><string>World of Zacusca</string>
  <key>CFBundleIdentifier</key><string>ro.borcan.worldofzacusca</string>
  <key>CFBundleVersion</key><string>$VER</string>
  <key>CFBundleShortVersionString</key><string>$VER</string>
  <key>CFBundleExecutable</key><string>WorldOfZacusca</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>LSMinimumSystemVersion</key><string>11.0</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
if command -v rcodesign >/dev/null || [ -x "$HOME/.cargo/bin/rcodesign" ]; then
  RC="$(command -v rcodesign || echo "$HOME/.cargo/bin/rcodesign")"
  "$RC" sign "$APP" >/dev/null 2>&1 && echo "mac app ad-hoc signed" || echo "WARNING: rcodesign failed"
fi
echo "built into $OUT"
