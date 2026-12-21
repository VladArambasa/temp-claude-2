// Keyboard + mouse input with pointer lock management and a drag-to-look
// fallback for browsers or embeds that refuse pointer lock.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();   // pressed this frame
    this.released = new Set();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.wheel = 0;
    this.buttons = new Set();
    this.clicked = new Set();
    this.locked = false;
    this.lockWanted = false;
    this.dragLook = false;      // fallback mode active
    this.lastLockFail = 0;
    this.listeners = [];
    this.onLockChange = null;
    this.enabled = true;

    const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); this.listeners.push([t, ev, fn, opt]); };

    on(window, 'keydown', (e) => {
      if (e.repeat) { if (this._isGameKey(e) || this.uiActive?.()) e.preventDefault(); return; }
      // menus and screens get first pick, synchronously (pointer lock needs a user gesture)
      if (this.onKeyDown && this.onKeyDown(e)) { e.preventDefault(); return; }
      this.keys.add(e.code);
      this.pressed.add(e.code);
      if (this._isGameKey(e)) e.preventDefault();
    });
    on(window, 'keyup', (e) => {
      this.keys.delete(e.code);
      this.released.add(e.code);
      this.onKeyUp?.(e);
    });
    on(window, 'blur', () => { this.keys.clear(); this.buttons.clear(); });
    on(document, 'mousemove', (e) => {
      if (this.locked || (this.dragLook && this.buttons.has(0) && this.dragging)) {
        // guard against the occasional giant jump some browsers emit on lock
        if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) {
          this.mouseDX += e.movementX;
          this.mouseDY += e.movementY;
        }
      }
    });
    on(canvas, 'mousedown', (e) => {
      this.buttons.add(e.button);
      this.clicked.add(e.button);
      if (this.dragLook) this.dragging = true;
      e.preventDefault();
    });
    on(window, 'mouseup', (e) => {
      this.buttons.delete(e.button);
      if (e.button === 0) this.dragging = false;
    });
    on(canvas, 'contextmenu', (e) => e.preventDefault());
    on(canvas, 'wheel', (e) => { this.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    on(document, 'pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === this.canvas;
      if (this.locked) this.dragLook = false;
      if (was && !this.locked) this.lastUnlock = performance.now();
      if (this.onLockChange && was !== this.locked) this.onLockChange(this.locked);
    });
    on(document, 'pointerlockerror', () => {
      this.lastLockFail = performance.now();
      this.dragLook = true;
    });
  }

  _isGameKey(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return false;
    return ['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F5', 'F9', 'Backquote'].includes(e.code) || (e.ctrlKey && e.code === 'KeyS');
  }

  requestLock() {
    this.lockWanted = true;
    if (this.locked) return;
    if (!this.canvas.requestPointerLock) { this.dragLook = true; return; }
    try {
      let p;
      try { p = this.canvas.requestPointerLock({ unadjustedMovement: true }); } catch (_) { p = this.canvas.requestPointerLock(); }
      if (p && p.catch) {
        p.catch(() => {
          // unadjustedMovement unsupported, or lock refused: try plain, then fall back
          try {
            const p2 = this.canvas.requestPointerLock();
            if (p2 && p2.catch) p2.catch(() => { this.dragLook = true; });
          } catch (_) { this.dragLook = true; }
        });
      }
    } catch (_) { this.dragLook = true; }
  }

  exitLock() {
    this.lockWanted = false;
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (_) {} }
  }

  down(code) { return this.keys.has(code); }
  hit(code) { return this.pressed.has(code); }
  anyHit(...codes) { return codes.some((c) => this.pressed.has(c)); }
  mouseDown(b = 0) { return this.buttons.has(b); }
  mouseHit(b = 0) { return this.clicked.has(b); }

  // consumed at end of each frame
  endFrame() {
    this.pressed.clear();
    this.released.clear();
    this.clicked.clear();
    this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0;
  }

  clearAll() { this.keys.clear(); this.buttons.clear(); this.endFrame(); }
}
