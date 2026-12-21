//go:build darwin

package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

func userDataDir() (string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, "Library", "Application Support", "World of Zacusca"), nil
}

func appBrowsers() []string {
	home, _ := os.UserHomeDir()
	var out []string
	for _, root := range []string{"/Applications", filepath.Join(home, "Applications")} {
		out = append(out,
			filepath.Join(root, "Google Chrome.app/Contents/MacOS/Google Chrome"),
			filepath.Join(root, "Microsoft Edge.app/Contents/MacOS/Microsoft Edge"),
			filepath.Join(root, "Brave Browser.app/Contents/MacOS/Brave Browser"),
			filepath.Join(root, "Chromium.app/Contents/MacOS/Chromium"),
			filepath.Join(root, "Vivaldi.app/Contents/MacOS/Vivaldi"),
			filepath.Join(root, "Arc.app/Contents/MacOS/Arc"),
		)
	}
	return out
}

func openDefault(url string) error { return exec.Command("open", url).Start() }

func hideConsole(cmd *exec.Cmd) {}

func showError(msg string) {
	esc := strings.ReplaceAll(strings.ReplaceAll(msg, `\`, `\\`), `"`, `\"`)
	_ = exec.Command("osascript", "-e", `display alert "World of Zacusca" message "`+esc+`" as critical`).Run()
}
