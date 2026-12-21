//go:build !windows && !darwin

package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
)

func userDataDir() (string, error) {
	if x := os.Getenv("XDG_DATA_HOME"); x != "" {
		return filepath.Join(x, "world-of-zacusca"), nil
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, ".local", "share", "world-of-zacusca"), nil
}

func appBrowsers() []string {
	return []string{
		"chromium", "chromium-browser", "google-chrome", "google-chrome-stable", "brave-browser", "brave",
		"microsoft-edge", "microsoft-edge-stable", "vivaldi", "vivaldi-stable",
		"/var/lib/flatpak/exports/bin/org.chromium.Chromium", "/var/lib/flatpak/exports/bin/com.google.Chrome",
		"/snap/bin/chromium",
	}
}

func openDefault(url string) error {
	for _, b := range []string{"xdg-open", "gio", "sensible-browser", "x-www-browser", "firefox", "kde-open5", "gnome-open"} {
		if p, err := exec.LookPath(b); err == nil {
			args := []string{url}
			if b == "gio" {
				args = []string{"open", url}
			}
			return exec.Command(p, args...).Start()
		}
	}
	return fmt.Errorf("no browser launcher found")
}

func hideConsole(cmd *exec.Cmd) {}

func showError(msg string) {
	fmt.Fprintln(os.Stderr, msg)
	for _, c := range [][]string{
		{"zenity", "--error", "--title=World of Zacusca", "--text=" + msg},
		{"kdialog", "--title", "World of Zacusca", "--error", msg},
		{"xmessage", "-center", msg},
		{"notify-send", "World of Zacusca", msg},
	} {
		if p, err := exec.LookPath(c[0]); err == nil {
			_ = exec.Command(p, c[1:]...).Run()
			return
		}
	}
}
