#!/usr/bin/env bash
# Builds every download of World of Zacusca into dist/release:
#   Windows  : Setup.exe (NSIS, per-user) and a portable zip
#   macOS    : universal .app in a .dmg and a .zip (ad-hoc signed)
#   Linux    : .deb, .rpm and Arch packages (x86_64 + aarch64) and a portable
#              tarball with install.sh for every other distribution
#   Web      : a zip of the static web build, for any web server
# Needs: node, go, makensis, x86_64-w64-mingw32-windres, llvm-lipo, xorriso,
#        dpkg-deb, rpmbuild, bsdtar, zstd, zip; optional: rcodesign, png2icns.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VER="$(node -p "require('$ROOT/package.json').version")"
DATE="$(date -u +%Y-%m-%d)"
OUT="$ROOT/dist/release"
ST="$ROOT/dist/stage"
APP=world-of-zacusca
rm -rf "$OUT" "$ST"
mkdir -p "$OUT" "$ST"
log() { printf '\n== %s\n' "$*"; }
readme() { sed "s/@VERSION@/$VER/g" "$ROOT/packaging/README.txt" > "$1"; }

# ------------------------------------------------------------------ web build
log "web build"
node "$ROOT/scripts/build-web.mjs"
rm -rf "$ROOT/launcher/game"
cp -r "$ROOT/dist/web" "$ROOT/launcher/game"

# ------------------------------------------------------------------ launchers
log "launchers"
cd "$ROOT/launcher"
cp "$ROOT/assets/icons/icon.ico" icon.ico
IFS=. read -r V1 V2 V3 <<<"$VER"
cat > winres.rc <<RC
1 ICON "icon.ico"
1 VERSIONINFO
FILEVERSION $V1,$V2,$V3,0
PRODUCTVERSION $V1,$V2,$V3,0
BEGIN
  BLOCK "StringFileInfo"
  BEGIN
    BLOCK "040904B0"
    BEGIN
      VALUE "CompanyName", "World of Zacusca"
      VALUE "FileDescription", "World of Zacusca"
      VALUE "ProductName", "World of Zacusca"
      VALUE "FileVersion", "$VER"
      VALUE "ProductVersion", "$VER"
      VALUE "OriginalFilename", "WorldOfZacusca.exe"
      VALUE "LegalCopyright", "MIT License"
    END
  END
  BLOCK "VarFileInfo"
  BEGIN
    VALUE "Translation", 0x409, 1200
  END
END
RC
x86_64-w64-mingw32-windres --preprocessor=cpp --preprocessor-arg=-E --preprocessor-arg=-xc winres.rc -O coff -o rsrc_windows_amd64.syso
LD="-s -w -X main.Version=$VER"
gob() { CGO_ENABLED=0 GOOS=$1 GOARCH=$2 go build -trimpath -ldflags "$LD $4" -o "$3" . ; }
gob windows amd64 "$ST/win/WorldOfZacusca.exe" "-H windowsgui"
gob darwin amd64 "$ST/mac-amd64" ""
gob darwin arm64 "$ST/mac-arm64" ""
gob linux amd64 "$ST/linux-x86_64/$APP" ""
gob linux arm64 "$ST/linux-aarch64/$APP" ""
cd "$ROOT"

# ------------------------------------------------------------------ Windows
log "windows"
W="$ST/win"
cp "$ROOT/assets/icons/icon.ico" "$W/icon.ico"
readme "$W/README.txt"
sed 's/$/\r/' "$W/README.txt" > "$W/README.tmp" && mv "$W/README.tmp" "$W/README.txt"
sed 's/$/\r/' "$ROOT/LICENSE.txt" > "$W/LICENSE.txt"
makensis -V2 -DVERSION="$VER" -DSRC="$W" -DOUT="$OUT/WorldOfZacusca-$VER-Windows-Setup.exe" "$ROOT/packaging/windows/installer.nsi"
(cd "$W" && zip -q -9 "$OUT/WorldOfZacusca-$VER-Windows-Portable.zip" WorldOfZacusca.exe README.txt LICENSE.txt)

# ------------------------------------------------------------------ macOS
log "macos"
M="$ST/mac/World of Zacusca.app"
mkdir -p "$M/Contents/MacOS" "$M/Contents/Resources"
LIPO="$(command -v llvm-lipo || command -v llvm-lipo-18 || ls /usr/lib/llvm-*/bin/llvm-lipo | head -1)"
"$LIPO" -create "$ST/mac-amd64" "$ST/mac-arm64" -output "$M/Contents/MacOS/WorldOfZacusca"
chmod 755 "$M/Contents/MacOS/WorldOfZacusca"
I="$ROOT/assets/icons"
png2icns "$M/Contents/Resources/AppIcon.icns" "$I/icon-16.png" "$I/icon-32.png" "$I/icon-128.png" "$I/icon-256.png" "$I/icon-512.png" "$I/icon-1024.png" >/dev/null
cat > "$M/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>World of Zacusca</string>
  <key>CFBundleDisplayName</key><string>World of Zacusca</string>
  <key>CFBundleIdentifier</key><string>ro.borcan.worldofzacusca</string>
  <key>CFBundleVersion</key><string>$VER</string>
  <key>CFBundleShortVersionString</key><string>$VER</string>
  <key>CFBundleExecutable</key><string>WorldOfZacusca</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
  <key>LSApplicationCategoryType</key><string>public.app-category.role-playing-games</string>
  <key>LSMinimumSystemVersion</key><string>11.0</string>
  <key>LSUIElement</key><true/>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSHumanReadableCopyright</key><string>MIT License. Any resemblance to actual grandmothers is purely unavoidable.</string>
</dict>
</plist>
PLIST
printf 'APPL????' > "$M/Contents/PkgInfo"
RC="$(command -v rcodesign || echo "$HOME/.cargo/bin/rcodesign")"
if [ -x "$RC" ]; then "$RC" sign "$M" >/dev/null 2>&1 && echo "ad-hoc signed"; else echo "rcodesign not found: app left unsigned"; fi
readme "$ST/mac/README.txt"
cp "$ROOT/LICENSE.txt" "$ST/mac/LICENSE.txt"
(cd "$ST/mac" && zip -q -9 -r -y "$OUT/WorldOfZacusca-$VER-macOS.zip" "World of Zacusca.app" README.txt LICENSE.txt)
D="$ST/dmg"
mkdir -p "$D"
cp -R "$M" "$D/"
ln -s /Applications "$D/Applications"
cp "$ST/mac/README.txt" "$D/README.txt"
xorriso -as mkisofs -quiet -V "World of Zacusca" -r -J -joliet-long -o "$OUT/WorldOfZacusca-$VER-macOS.dmg" "$D"

# ------------------------------------------------------------------ Linux
log "linux"
for A in x86_64 aarch64; do
  case $A in x86_64) DEB=amd64; ARCHPKG=x86_64 ;; aarch64) DEB=arm64; ARCHPKG=aarch64 ;; esac
  BIN="$ST/linux-$A/$APP"
  # common file tree under /usr
  T="$ST/tree-$A"
  mkdir -p "$T/usr/bin" "$T/usr/share/applications" "$T/usr/share/metainfo" "$T/usr/share/doc/$APP"
  install -m 755 "$BIN" "$T/usr/bin/$APP"
  install -m 644 "$ROOT/packaging/linux/$APP.desktop" "$T/usr/share/applications/$APP.desktop"
  sed -e "s/@VERSION@/$VER/" -e "s/@DATE@/$DATE/" "$ROOT/packaging/linux/ro.borcan.worldofzacusca.metainfo.xml" > "$T/usr/share/metainfo/ro.borcan.worldofzacusca.metainfo.xml"
  for s in 16 32 48 64 128 256 512; do
    install -D -m 644 "$ROOT/assets/icons/icon-$s.png" "$T/usr/share/icons/hicolor/${s}x${s}/apps/$APP.png"
  done
  readme "$T/usr/share/doc/$APP/README.txt"
  cp "$ROOT/LICENSE.txt" "$T/usr/share/doc/$APP/copyright"
  SIZE_K=$(du -sk "$T/usr" | cut -f1)

  # .deb
  DD="$ST/deb-$A"
  mkdir -p "$DD/DEBIAN"
  cp -a "$T/usr" "$DD/"
  cat > "$DD/DEBIAN/control" <<CTRL
Package: $APP
Version: $VER
Section: games
Priority: optional
Architecture: $DEB
Installed-Size: $SIZE_K
Maintainer: World of Zacusca <noreply@worldofzacusca.invalid>
Recommends: chromium | chromium-browser | google-chrome-stable | microsoft-edge-stable | brave-browser | firefox | firefox-esr | www-browser
Homepage: https://worldofzacusca.invalid
Description: humorous Romanian low-poly open-world RPG about zacusca
 You arrive by bus in the village of Borcanu de Jos. You are late. For the
 peppers. Explore the village, the forest, the monastery of the Sacred Borcan,
 the Onion Cave and the abandoned factory; talk to grandmothers, settle a fence
 dispute and stir the Great Boiling. Runs in a browser window; fully offline.
CTRL
  cat > "$DD/DEBIAN/postinst" <<'POST'
#!/bin/sh
set -e
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database -q /usr/share/applications || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q -t /usr/share/icons/hicolor || true
exit 0
POST
  cp "$DD/DEBIAN/postinst" "$DD/DEBIAN/postrm"
  chmod 755 "$DD/DEBIAN/postinst" "$DD/DEBIAN/postrm"
  dpkg-deb --root-owner-group -Zxz --build "$DD" "$OUT/${APP}_${VER}_${DEB}.deb" >/dev/null

  # .rpm
  RB="$ST/rpmbuild-$A"
  mkdir -p "$RB"/{BUILD,RPMS,SOURCES,SPECS,SRPMS,BUILDROOT}
  cat > "$RB/SPECS/$APP.spec" <<SPEC
%define debug_package %{nil}
%global __os_install_post %{nil}
%global _build_id_links none
Name: $APP
Version: $VER
Release: 1
Summary: Humorous Romanian low-poly open-world RPG about zacusca
License: MIT
URL: https://worldofzacusca.invalid
AutoReqProv: no
Recommends: (chromium or google-chrome-stable or microsoft-edge-stable or firefox)
%description
You arrive by bus in the village of Borcanu de Jos. You are late. For the
peppers. Explore the village, the forest, the monastery of the Sacred Borcan,
the Onion Cave and the abandoned factory. Runs in a browser window, offline.
%install
mkdir -p %{buildroot}
cp -a $T/usr %{buildroot}/
%post
update-desktop-database -q /usr/share/applications >/dev/null 2>&1 || :
gtk-update-icon-cache -q -t /usr/share/icons/hicolor >/dev/null 2>&1 || :
%postun
update-desktop-database -q /usr/share/applications >/dev/null 2>&1 || :
%files
/usr/bin/$APP
/usr/share/applications/$APP.desktop
/usr/share/metainfo/ro.borcan.worldofzacusca.metainfo.xml
/usr/share/icons/hicolor/*/apps/$APP.png
%doc /usr/share/doc/$APP
SPEC
  rpmbuild --quiet --define "_topdir $RB" --target "$A" -bb "$RB/SPECS/$APP.spec" >/dev/null 2>&1 || rpmbuild --define "_topdir $RB" --target "$A" -bb "$RB/SPECS/$APP.spec"
  cp "$RB"/RPMS/*/"$APP-$VER-1.$A.rpm" "$OUT/"

  # Arch Linux package (.pkg.tar.zst)
  AP="$ST/arch-$A"
  mkdir -p "$AP"
  cp -a "$T/usr" "$AP/"
  mkdir -p "$AP/usr/share/licenses/$APP"
  cp "$ROOT/LICENSE.txt" "$AP/usr/share/licenses/$APP/LICENSE"
  BUILDDATE=$(date -u +%s)
  cat > "$AP/.PKGINFO" <<PKGINFO
pkgname = $APP
pkgbase = $APP
pkgver = $VER-1
pkgdesc = Humorous Romanian low-poly open-world RPG about zacusca
url = https://worldofzacusca.invalid
builddate = $BUILDDATE
packager = World of Zacusca
size = $((SIZE_K * 1024))
arch = $ARCHPKG
license = MIT
optdepend = chromium: best window for the game
optdepend = firefox: plays in a browser tab
PKGINFO
  (cd "$AP" && LANG=C bsdtar -czf .MTREE --format=mtree --options='!all,use-set,type,uid,gid,mode,time,size,md5,sha256,link' .PKGINFO usr)
  (cd "$AP" && LANG=C bsdtar -cf - --uid 0 --gid 0 --uname root --gname root .MTREE .PKGINFO usr | zstd -q -19 -T0 -o "$OUT/$APP-$VER-1-$ARCHPKG.pkg.tar.zst")

  # AppImage-style single file (runs anywhere; integrates with AppImageLauncher)
  AD="$ST/appdir-$A"
  mkdir -p "$AD/usr/bin" "$AD/usr/share/applications" "$AD/usr/share/metainfo"
  install -m 755 "$BIN" "$AD/usr/bin/$APP"
  ln -s "usr/bin/$APP" "$AD/AppRun"
  cp "$ROOT/packaging/linux/$APP.desktop" "$AD/$APP.desktop"
  cp "$ROOT/packaging/linux/$APP.desktop" "$AD/usr/share/applications/$APP.desktop"
  cp "$T/usr/share/metainfo/ro.borcan.worldofzacusca.metainfo.xml" "$AD/usr/share/metainfo/"
  cp -r "$T/usr/share/icons" "$AD/usr/share/"
  cp "$ROOT/assets/icons/icon-256.png" "$AD/$APP.png"
  ln -s "$APP.png" "$AD/.DirIcon"
  python3 "$ROOT/scripts/make-appimage.py" "$BIN" "$AD" "$OUT/WorldOfZacusca-$VER-$A.AppImage"

  # portable tarball with install.sh, for every other distribution
  PT="$ST/WorldOfZacusca-$VER-Linux-$A"
  mkdir -p "$PT/icons"
  install -m 755 "$BIN" "$PT/$APP"
  install -m 755 "$ROOT/packaging/linux/install.sh" "$ROOT/packaging/linux/uninstall.sh" "$PT/"
  cp "$ROOT/packaging/linux/$APP.desktop" "$T/usr/share/metainfo/ro.borcan.worldofzacusca.metainfo.xml" "$PT/"
  for s in 16 32 48 64 128 256 512; do cp "$ROOT/assets/icons/icon-$s.png" "$PT/icons/"; done
  readme "$PT/README.txt"
  cp "$ROOT/LICENSE.txt" "$PT/LICENSE.txt"
  tar -C "$ST" --owner=0 --group=0 -czf "$OUT/WorldOfZacusca-$VER-Linux-$A.tar.gz" "WorldOfZacusca-$VER-Linux-$A"
done

# ------------------------------------------------------------------ web & source
log "web and source"
(cd "$ROOT/dist" && rm -rf "WorldOfZacusca-$VER-Web" && cp -r web "WorldOfZacusca-$VER-Web" && zip -q -9 -r "$OUT/WorldOfZacusca-$VER-Web.zip" "WorldOfZacusca-$VER-Web" && rm -rf "WorldOfZacusca-$VER-Web")
(cd "$ROOT/.." && zip -q -9 -r "$OUT/WorldOfZacusca-$VER-Source.zip" "$(basename "$ROOT")" \
  -x "*/node_modules/*" "*/dist/*" "*/launcher/game/*" "*/launcher/*.syso" "*/tests/tmp/*" "*/.git/*")

# ------------------------------------------------------------------ checksums
(cd "$OUT" && sha256sum * > SHA256SUMS.txt)
log "done"
ls -la "$OUT"
