//go:build windows

package main

import "os"

// On Windows the browser exits by itself when its window closes.
func terminate(p *os.Process) {}
