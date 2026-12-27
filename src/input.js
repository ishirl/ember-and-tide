import { LEFT, RIGHT, UP } from './const.js';

const ARROWS = { ArrowLeft: LEFT, ArrowRight: RIGHT, ArrowUp: UP };
const WASD = { KeyA: LEFT, KeyD: RIGHT, KeyW: UP };
const SPACE = { Space: UP };
const ALL = { ...ARROWS, ...WASD, ...SPACE, ArrowDown: 0, KeyS: 0 };

// Keyboard, touch pads and gamepads, reduced to input bits per 60 Hz tick.
// `active()` says whether the game currently owns the keyboard.
export function createInput({ active, onKey }) {
  const down = new Set();
  const tapped = new Set(); // pressed since the last read, so a tap shorter than a tick still counts
  const touches = new Map(); // pointerId -> bits
  let touchTapped = 0;

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = e.target instanceof Element && e.target.closest('input,textarea,select');
    if (typing) return;
    if (active() && e.code in ALL) {
      e.preventDefault();
      if (!e.repeat) { down.add(e.code); tapped.add(e.code); }
      return;
    }
    if (!e.repeat && onKey(e)) e.preventDefault();
  });
  addEventListener('keyup', (e) => { down.delete(e.code); });

  const clear = () => { down.clear(); tapped.clear(); touches.clear(); touchTapped = 0; for (const p of pads) p.paint(); };
  addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);

  const pads = [];
  // zones: array of bits laid out left to right across the element; a finger may slide between them
  function addPad(el, zones) {
    const kids = [...el.children];
    const paint = () => {
      let bits = 0;
      for (const b of touches.values()) bits |= b;
      zones.forEach((z, i) => kids[i]?.classList.toggle('down', !!(bits & z)));
    };
    const at = (e) => {
      const r = el.getBoundingClientRect();
      const i = Math.floor(((e.clientX - r.left) / r.width) * zones.length);
      return zones[Math.max(0, Math.min(zones.length - 1, i))];
    };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
      const b = at(e); touches.set(e.pointerId, b); touchTapped |= b; paint();
    });
    el.addEventListener('pointermove', (e) => { if (touches.has(e.pointerId)) { touches.set(e.pointerId, at(e)); paint(); } });
    const end = (e) => { if (touches.delete(e.pointerId)) paint(); };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, end);
    for (const t of ['touchstart', 'touchmove', 'contextmenu']) el.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    pads.push({ paint });
  }

  const pick = (table) => {
    let b = 0;
    for (const c in table) if (down.has(c) || tapped.has(c)) b |= table[c];
    return b;
  };
  function touchBits() { let b = touchTapped; for (const v of touches.values()) b |= v; return b; }
  function padBits(n) {
    const list = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const g = list[n];
    if (!g) return 0;
    const x = g.axes[0] || 0, on = (i) => g.buttons[i]?.pressed;
    return (x < -0.35 || on(14) ? LEFT : 0) | (x > 0.35 || on(15) ? RIGHT : 0) | (on(0) || on(1) || on(12) ? UP : 0);
  }
  const noOpposites = (b) => ((b & 3) === 3 ? b & ~3 : b);

  return {
    addPad, clear,
    /** one player: arrows, WASD, space, touch, first gamepad */
    solo() {
      const b = noOpposites(pick(ARROWS) | pick(WASD) | pick(SPACE) | touchBits() | padBits(0));
      tapped.clear(); touchTapped = 0;
      return b;
    },
    /** two players on one device: [fire, water]; touch drives `touchFor` */
    both(swap, touchFor) {
      let a = pick(ARROWS), w = pick(WASD);
      if (swap) [a, w] = [w, a];
      const out = [a | padBits(0), w | padBits(1)];
      out[touchFor] |= touchBits();
      tapped.clear(); touchTapped = 0;
      return out.map(noOpposites);
    },
  };
}
