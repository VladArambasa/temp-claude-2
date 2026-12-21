#!/bin/sh
# World of Zacusca — installer for any Linux distribution.
#
#   ./install.sh            install for your user only (no password needed)
#   sudo ./install.sh --system   install for everyone, into /usr/local
#
# The game is one self-contained program; it needs no other packages,
# only a web browser (any recent Chromium, Chrome, Edge, Brave or Firefox).
set -eu

HERE="$(cd "$(dirname "$0")" && pwd)"
APP=world-of-zacusca

if [ "${1:-}" = "--system" ]; then
  PREFIX=/usr/local
  BIN="$PREFIX/bin"
  SHARE="$PREFIX/share"
else
  PREFIX="$HOME/.local"
  BIN="$PREFIX/bin"
  SHARE="${XDG_DATA_HOME:-$HOME/.local/share}"
fi

ARCH="$(uname -m)"
case "$ARCH" in
  x86_64|amd64) SRC="$HERE/$APP" ;;
  aarch64|arm64) SRC="$HERE/$APP" ;;
  *) echo "Sorry, this package is for 64-bit PCs (x86_64) or 64-bit ARM (aarch64). Your machine is: $ARCH"; exit 1 ;;
esac
if ! "$SRC" --version >/dev/null 2>&1; then
  echo "This download does not match your processor ($ARCH). Please get the other Linux download (x86_64 or aarch64)."
  exit 1
fi

echo "Installing World of Zacusca into $PREFIX ..."
mkdir -p "$BIN" "$SHARE/applications" "$SHARE/metainfo"
install -m 755 "$SRC" "$BIN/$APP"
for s in 16 32 48 64 128 256 512; do
  mkdir -p "$SHARE/icons/hicolor/${s}x${s}/apps"
  install -m 644 "$HERE/icons/icon-$s.png" "$SHARE/icons/hicolor/${s}x${s}/apps/$APP.png"
done
sed "s|^Exec=.*|Exec=$BIN/$APP|" "$HERE/$APP.desktop" > "$SHARE/applications/$APP.desktop"
chmod 644 "$SHARE/applications/$APP.desktop"
install -m 644 "$HERE/ro.borcan.worldofzacusca.metainfo.xml" "$SHARE/metainfo/" 2>/dev/null || true
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$SHARE/applications" >/dev/null 2>&1 || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q -t "$SHARE/icons/hicolor" >/dev/null 2>&1 || true

echo
echo "Done. Start \"World of Zacusca\" from your applications menu,"
echo "or run:  $BIN/$APP"
case ":$PATH:" in *":$BIN:"*) ;; *) echo "(Note: $BIN is not in your PATH, so use the full path or the menu.)";; esac
echo "To uninstall, run ./uninstall.sh (with the same options)."
