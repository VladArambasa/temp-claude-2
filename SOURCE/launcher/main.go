// World of Zacusca — desktop launcher.
//
// The whole game (HTML, JavaScript, fonts) is embedded in this executable.
// The launcher serves it on 127.0.0.1 only, opens it in a browser window,
// keeps save games as real files in the user's data folder, and quits when
// the game window is closed. No internet connection is needed or used.
package main

import (
	"context"
	"embed"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"log"
	"mime"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

//go:embed all:game
var gameFS embed.FS

// Version is set at build time with -ldflags "-X main.Version=..."
var Version = "dev"

const (
	appID         = "world-of-zacusca"
	preferredPort = 47474
)

var (
	lastAlive  atomic.Int64 // unix milliseconds of the last sign of life from the game page
	byeAt      atomic.Int64 // unix milliseconds of the last "page is closing" beacon
	quitOnce   sync.Once
	quitCh     = make(chan struct{})
	slotRe     = regexp.MustCompile(`^[a-zA-Z0-9_-]{1,40}$`)
	dataDir    string
	saveDir    string
	settingDir string

	winMu   sync.Mutex
	winProc *os.Process // the app-mode browser window we started, while it runs
)

func main() {
	port := flag.Int("port", preferredPort, "port to listen on (0 = any free port)")
	noBrowser := flag.Bool("no-browser", false, "only start the server, do not open a window")
	useDefault := flag.Bool("default-browser", false, "open the game in your normal browser instead of an app window")
	showVersion := flag.Bool("version", false, "print the version and exit")
	flag.Parse()
	if *showVersion {
		fmt.Println("World of Zacusca", Version)
		return
	}

	var err error
	dataDir, err = userDataDir()
	if err != nil {
		fatal("Could not find a folder for save games: %v", err)
	}
	saveDir = filepath.Join(dataDir, "saves")
	settingDir = filepath.Join(dataDir, "settings")
	for _, d := range []string{saveDir, settingDir} {
		if err := os.MkdirAll(d, 0o755); err != nil {
			fatal("Could not create %s: %v", d, err)
		}
	}
	setupLog()
	log.Printf("World of Zacusca %s starting; data in %s", Version, dataDir)

	for ext, typ := range map[string]string{
		".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
		".css": "text/css; charset=utf-8", ".html": "text/html; charset=utf-8",
		".json": "application/json", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2",
		".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml",
	} {
		_ = mime.AddExtensionType(ext, typ)
	}

	// Already running? Then just show the window again.
	if *port != 0 && alreadyRunning(*port) {
		url := fmt.Sprintf("http://127.0.0.1:%d/", *port)
		log.Printf("already running on %s", url)
		if !*noBrowser {
			openWindow(url, *useDefault, false)
		}
		return
	}

	ln, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", *port))
	if err != nil {
		log.Printf("port %d busy (%v), using another", *port, err)
		ln, err = net.Listen("tcp", "127.0.0.1:0")
		if err != nil {
			fatal("Could not start the game server: %v", err)
		}
	}
	url := fmt.Sprintf("http://%s/", ln.Addr().String())
	log.Printf("serving on %s", url)

	srv := &http.Server{Handler: routes(), ReadHeaderTimeout: 10 * time.Second}
	go func() {
		if err := srv.Serve(ln); err != nil && !errors.Is(err, http.ErrServerClosed) {
			fatal("The game server stopped: %v", err)
		}
	}()

	fmt.Println("World of Zacusca is running at", url)
	fmt.Println("Save games:", saveDir)

	// Quit when the game window closes (app window) or stops pinging (normal browser tab).
	go watchdog()
	if !*noBrowser {
		go func() {
			time.Sleep(150 * time.Millisecond)
			openWindow(url, *useDefault, true)
		}()
	}

	<-quitCh
	log.Printf("shutting down")
	// A browser we started for the game (e.g. Chrome on macOS, which keeps running
	// without windows) is asked to exit too. It uses its own profile, so this never
	// touches the player's normal browser.
	closeWindow()
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	_ = srv.Shutdown(ctx)
}

func closeWindow() {
	winMu.Lock()
	p := winProc
	winProc = nil
	winMu.Unlock()
	if p != nil {
		terminate(p)
	}
}

func quit(reason string) {
	quitOnce.Do(func() {
		log.Printf("quit: %s", reason)
		close(quitCh)
	})
}

func watchdog() {
	start := time.Now()
	for {
		time.Sleep(15 * time.Second)
		la := lastAlive.Load()
		if la == 0 {
			// nobody ever connected: give the browser plenty of time to start
			if time.Since(start) > 10*time.Minute {
				quit("no game window ever connected")
				return
			}
			continue
		}
		if time.Now().UnixMilli()-la > 150_000 {
			quit("the game window stopped answering")
			return
		}
	}
}

func alreadyRunning(port int) bool {
	c := http.Client{Timeout: 700 * time.Millisecond}
	r, err := c.Get(fmt.Sprintf("http://127.0.0.1:%d/api/ping", port))
	if err != nil {
		return false
	}
	defer r.Body.Close()
	var j map[string]any
	if json.NewDecoder(r.Body).Decode(&j) != nil {
		return false
	}
	return j["app"] == appID
}

// ---------------------------------------------------------------- HTTP

func routes() http.Handler {
	sub, err := fs.Sub(gameFS, "game")
	if err != nil {
		fatal("Game files are missing from this build: %v", err)
	}
	files := http.FileServer(http.FS(sub))
	mux := http.NewServeMux()
	mux.HandleFunc("/__alive", func(w http.ResponseWriter, r *http.Request) {
		lastAlive.Store(time.Now().UnixMilli())
		w.WriteHeader(http.StatusNoContent)
	})
	mux.HandleFunc("/api/ping", func(w http.ResponseWriter, r *http.Request) {
		lastAlive.Store(time.Now().UnixMilli())
		writeJSON(w, map[string]any{"app": appID, "version": Version, "saves": saveDir})
	})
	// The page sends this when it is closed (or reloaded). A reload says hello
	// again within a moment; a closed window does not, and then we exit.
	mux.HandleFunc("/api/bye", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			http.Error(w, "POST only", http.StatusMethodNotAllowed)
			return
		}
		at := time.Now().UnixMilli()
		byeAt.Store(at)
		w.WriteHeader(http.StatusNoContent)
		go func() {
			time.Sleep(8 * time.Second)
			if lastAlive.Load() < at && byeAt.Load() == at {
				quit("the game page was closed")
			}
		}()
	})
	mux.HandleFunc("/api/quit", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			http.Error(w, "POST only", http.StatusMethodNotAllowed)
			return
		}
		w.WriteHeader(http.StatusNoContent)
		go func() { time.Sleep(300 * time.Millisecond); quit("player chose Quit") }()
	})
	mux.HandleFunc("/api/saves", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, listSaves())
	})
	mux.HandleFunc("/api/saves/", func(w http.ResponseWriter, r *http.Request) {
		storeHandler(w, r, saveDir, strings.TrimPrefix(r.URL.Path, "/api/saves/"))
	})
	mux.HandleFunc("/api/settings/", func(w http.ResponseWriter, r *http.Request) {
		storeHandler(w, r, settingDir, strings.TrimPrefix(r.URL.Path, "/api/settings/"))
	})
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-cache")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		files.ServeHTTP(w, r)
	})
	return localOnly(mux)
}

// Only answer requests addressed to this machine (blocks DNS-rebinding tricks).
func localOnly(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		host := r.Host
		if h, _, err := net.SplitHostPort(host); err == nil {
			host = h
		}
		if host != "127.0.0.1" && host != "localhost" && host != "[::1]" && host != "::1" {
			http.Error(w, "forbidden", http.StatusForbidden)
			return
		}
		if strings.HasPrefix(r.URL.Path, "/api/") && r.Method != http.MethodGet {
			if o := r.Header.Get("Origin"); o != "" && !strings.HasPrefix(o, "http://127.0.0.1:") && !strings.HasPrefix(o, "http://localhost:") {
				http.Error(w, "forbidden", http.StatusForbidden)
				return
			}
		}
		next.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	_ = json.NewEncoder(w).Encode(v)
}

func storeHandler(w http.ResponseWriter, r *http.Request, dir, name string) {
	if !slotRe.MatchString(name) {
		http.Error(w, "bad name", http.StatusBadRequest)
		return
	}
	path := filepath.Join(dir, name+".json")
	switch r.Method {
	case http.MethodGet:
		b, err := os.ReadFile(path)
		if err != nil {
			http.Error(w, "not found", http.StatusNotFound)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-store")
		_, _ = w.Write(b)
	case http.MethodPut, http.MethodPost: // POST: navigator.sendBeacon while the window closes
		b, err := io.ReadAll(io.LimitReader(r.Body, 32<<20))
		if err != nil || !json.Valid(b) {
			http.Error(w, "bad data", http.StatusBadRequest)
			return
		}
		if err := writeAtomic(path, b); err != nil {
			log.Printf("write %s: %v", path, err)
			http.Error(w, "could not save", http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	case http.MethodDelete:
		_ = os.Remove(path)
		w.WriteHeader(http.StatusNoContent)
	default:
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
	}
}

func writeAtomic(path string, b []byte) error {
	tmp, err := os.CreateTemp(filepath.Dir(path), ".tmp-*")
	if err != nil {
		return err
	}
	if _, err := tmp.Write(b); err != nil {
		tmp.Close()
		os.Remove(tmp.Name())
		return err
	}
	if err := tmp.Sync(); err != nil {
		tmp.Close()
		os.Remove(tmp.Name())
		return err
	}
	tmp.Close()
	if err := os.Rename(tmp.Name(), path); err != nil {
		// Windows cannot rename over an existing file on some filesystems
		_ = os.Remove(path)
		if err2 := os.Rename(tmp.Name(), path); err2 != nil {
			os.Remove(tmp.Name())
			return err2
		}
	}
	return nil
}

type saveInfo struct {
	Slot string          `json:"slot"`
	Meta json.RawMessage `json:"meta"`
}

func listSaves() []saveInfo {
	out := []saveInfo{}
	entries, err := os.ReadDir(saveDir)
	if err != nil {
		return out
	}
	for _, e := range entries {
		name := e.Name()
		if e.IsDir() || !strings.HasSuffix(name, ".json") {
			continue
		}
		slot := strings.TrimSuffix(name, ".json")
		if !slotRe.MatchString(slot) {
			continue
		}
		b, err := os.ReadFile(filepath.Join(saveDir, name))
		if err != nil {
			continue
		}
		var head struct {
			Meta json.RawMessage `json:"meta"`
		}
		if json.Unmarshal(b, &head) != nil {
			continue
		}
		if len(head.Meta) == 0 {
			head.Meta = json.RawMessage("{}")
		}
		out = append(out, saveInfo{Slot: slot, Meta: head.Meta})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Slot < out[j].Slot })
	return out
}

// ---------------------------------------------------------------- window

// openWindow opens the game. It prefers a Chromium-based browser in "app"
// mode with its own profile, so the game gets a clean window of its own and
// we know when it is closed. Otherwise it uses the default browser.
func openWindow(url string, useDefault, owned bool) {
	if !useDefault && os.Getenv("WOZ_DEFAULT_BROWSER") == "" {
		for _, b := range appBrowsers() {
			if _, err := os.Stat(b); err != nil {
				if p, err2 := exec.LookPath(b); err2 == nil {
					b = p
				} else {
					continue
				}
			}
			profile := filepath.Join(dataDir, "window")
			args := []string{
				"--app=" + url,
				"--user-data-dir=" + profile,
				"--no-first-run", "--no-default-browser-check",
				"--disable-features=Translate,MediaRouter",
				"--autoplay-policy=no-user-gesture-required",
				"--window-size=1366,800",
				"--class=WorldOfZacusca",
			}
			cmd := exec.Command(b, args...)
			hideConsole(cmd)
			if err := cmd.Start(); err != nil {
				log.Printf("could not start %s: %v", b, err)
				continue
			}
			log.Printf("opened app window with %s", b)
			if owned {
				winMu.Lock()
				winProc = cmd.Process
				winMu.Unlock()
				go func() {
					start := time.Now()
					_ = cmd.Wait()
					winMu.Lock()
					if winProc == cmd.Process {
						winProc = nil
					}
					winMu.Unlock()
					// Some browsers hand the window to an existing process and exit at once;
					// in that case we keep running until the page stops pinging.
					if time.Since(start) > 4*time.Second {
						quit("game window closed")
					}
				}()
			}
			return
		}
	}
	if err := openDefault(url); err != nil {
		log.Printf("could not open a browser: %v", err)
		showError("World of Zacusca is running, but no web browser could be opened.\n\nOpen this address in your browser:\n" + url)
		return
	}
	log.Printf("opened default browser")
}

// ---------------------------------------------------------------- misc

func setupLog() {
	f, err := os.OpenFile(filepath.Join(dataDir, "launcher.log"), os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0o644)
	if err == nil {
		log.SetOutput(io.MultiWriter(f, os.Stderr))
	}
	log.SetFlags(log.Ldate | log.Ltime)
}

func fatal(format string, a ...any) {
	msg := fmt.Sprintf(format, a...)
	log.Print(msg)
	showError("World of Zacusca could not start.\n\n" + msg)
	os.Exit(1)
}
