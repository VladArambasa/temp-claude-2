#!/bin/sh
# World of Zacusca — uninstaller (use --system if you installed with --system).
# Your save games are kept unless you add --purge.
set -eu
APP=world-of-zacusca
PURGE=0
SYSTEM=0
for a in "$@"; do
  case "$a" in
    --system) SYSTEM=1 ;;
    --purge) PURGE=1 ;;
  esac
done
if [ $SYSTEM = 1 ]; then
  BIN=/usr/local/bin; SHARE=/usr/local/share
else
  BIN="$HOME/.local/bin"; SHARE="${XDG_DATA_HOME:-$HOME/.local/share}"
fi
rm -f "$BIN/$APP" "$SHARE/applications/$APP.desktop" "$SHARE/metainfo/ro.borcan.worldofzacusca.metainfo.xml"
for s in 16 32 48 64 128 256 512; do rm -f "$SHARE/icons/hicolor/${s}x${s}/apps/$APP.png"; done
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$SHARE/applications" >/dev/null 2>&1 || true
if [ $PURGE = 1 ]; then
  rm -rf "${XDG_DATA_HOME:-$HOME/.local/share}/world-of-zacusca"
  echo "World of Zacusca and its save games were removed."
else
  echo "World of Zacusca was removed. Your save games are still in ${XDG_DATA_HOME:-$HOME/.local/share}/world-of-zacusca (use --purge to delete them)."
fi
