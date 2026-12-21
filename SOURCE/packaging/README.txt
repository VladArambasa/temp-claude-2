WORLD OF ZACUSCA  —  A BORCAN RPG                                   version @VERSION@
=====================================================================================

A humorous Romanian low-poly open-world RPG. You arrive by bus in Borcanu de Jos.
You are late. For the peppers.

HOW TO PLAY
-----------
The game opens in a window of its own. Everything runs on your computer: nothing is
downloaded and you do not need an internet connection. Saves are kept as small files
in your user folder (see "Where are my saves?").

  Mouse ............ look around (click into the game first)
  W A S D .......... walk            Shift ...... run          Space ...... jump
  C / Ctrl ......... crouch (sneak)  E .......... talk, take, open doors
  Left mouse / F ... attack          Right mouse  block        R .......... use power
  Tab / I .......... inventory       J .......... journal      M .......... map
  K ................ skills          T .......... wait         F5 / F9 .... quicksave / quickload
  Esc .............. pause menu (save, load, options)

Requirements: a computer from roughly the last ten years and a web browser with WebGL 2
(Microsoft Edge, Google Chrome, Chromium, Brave, Firefox or Safari 15+). On Windows,
Edge is already installed. The game opens best in Chrome, Edge, Brave or Chromium,
which give it a clean window of its own; otherwise it opens as a tab in your browser.
If it runs slowly, open Options and lower "Render scale" and "Shadows".

INSTALLING
----------
WINDOWS (10 and 11)
  * Installer: run WorldOfZacusca-@VERSION@-Windows-Setup.exe. No administrator rights
    are needed. You get a Start-menu entry (and a desktop shortcut if you want one).
    Uninstall from Settings > Apps, like any program.
  * Portable: unzip WorldOfZacusca-@VERSION@-Windows-Portable.zip anywhere and
    double-click WorldOfZacusca.exe.
  The game is not code-signed, so Windows SmartScreen may say "Windows protected your
  PC". Click "More info", then "Run anyway".

macOS (11 Big Sur or newer, Apple Silicon and Intel)
  * Open WorldOfZacusca-@VERSION@-macOS.dmg (or unzip the .zip) and drag
    "World of Zacusca" into Applications.
  * The first time, macOS will refuse to open it because it is not notarised by Apple:
      - macOS 14 and older: right-click the app > Open > Open.
      - macOS 15 and newer: try to open it once, then go to System Settings >
        Privacy & Security, scroll down and click "Open Anyway".
    Or, in Terminal:  xattr -dr com.apple.quarantine "/Applications/World of Zacusca.app"

LINUX (any distribution, 64-bit x86 or ARM)
  * Debian, Ubuntu, Mint, Pop!_OS, elementary, Zorin, Kali ...:
        sudo apt install ./world-of-zacusca_@VERSION@_amd64.deb      (arm64 on ARM)
  * Fedora, RHEL, Rocky, Alma, openSUSE, Mageia ...:
        sudo dnf install ./world-of-zacusca-@VERSION@-1.x86_64.rpm    (zypper on openSUSE)
  * Arch, Manjaro, EndeavourOS, Garuda ...:
        sudo pacman -U world-of-zacusca-@VERSION@-1-x86_64.pkg.tar.zst
  * Any distribution, nothing to install (AppImage):
        chmod +x WorldOfZacusca-@VERSION@-x86_64.AppImage
        ./WorldOfZacusca-@VERSION@-x86_64.AppImage                    (aarch64 on ARM)
    It needs no FUSE and no root. (For a menu entry, use one of the packages above
    or the tarball below.)
  * Any other distribution, with a menu entry (Gentoo, Void, Alpine, NixOS, Slackware,
    Solus, ...):
        tar xf WorldOfZacusca-@VERSION@-Linux-x86_64.tar.gz
        cd WorldOfZacusca-@VERSION@-Linux-x86_64 && ./install.sh
    This installs into your home folder without root (or system-wide with
    "sudo ./install.sh --system"); "./uninstall.sh" removes it again. You can also
    just run ./world-of-zacusca directly.
  The program is a single static binary with no dependencies besides a web browser.
  On NixOS, the AppImage or the tarball's world-of-zacusca binary run as they are.

WHERE ARE MY SAVES?
-------------------
  Windows:  %APPDATA%\World of Zacusca\saves
  macOS:    ~/Library/Application Support/World of Zacusca/saves
  Linux:    ~/.local/share/world-of-zacusca/saves
Copy that folder to move your saves to another computer.

TROUBLESHOOTING
---------------
  * Nothing opens: open http://127.0.0.1:47474 in your browser while the game runs.
  * Black screen or "WebGL 2" message: update your browser and graphics drivers.
  * Start in your normal browser instead of an app window:  world-of-zacusca --default-browser
  * A log of the last start is in the same folder as the saves (launcher.log).

Any resemblance to actual grandmothers is purely unavoidable.
