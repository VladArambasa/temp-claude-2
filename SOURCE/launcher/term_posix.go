//go:build !windows

package main

import (
	"os"
	"syscall"
)

// terminate asks a browser we started to exit cleanly.
func terminate(p *os.Process) { _ = p.Signal(syscall.SIGTERM) }
