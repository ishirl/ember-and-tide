// Animated night behind the menus: embers rise on the warm side, bubbles on the cool side.
const N = 46;
const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

export function createBackdrop(canvas, still) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, bg = null;
  function resize() {
    const d = Math.min(1.5, devicePixelRatio || 1);
    w = canvas.width = Math.round(innerWidth * d); h = canvas.height = Math.round(innerHeight * d);
    bg = document.createElement('canvas'); bg.width = w; bg.height = h;
    const c = bg.getContext('2d');
    c.fillStyle = '#17111d'; c.fillRect(0, 0, w, h);
    const side = (x, a, b) => { const g = c.createRadialGradient(x, h * 1.05, 0, x, h * 1.05, Math.max(w * 0.62, h)); g.addColorStop(0, a); g.addColorStop(0.55, b); g.addColorStop(1, 'rgba(23,17,29,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); };
    side(0, 'rgba(196,76,34,.62)', 'rgba(110,40,44,.28)'); side(w, 'rgba(28,112,170,.62)', 'rgba(26,58,104,.3)');
    // temple silhouette: receding rows of pillars
    for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) {
      const pw = w * (0.034 + row * 0.018), x = ((i + (row ? 0.5 : 0)) / 8.5) * w - pw / 2, mid = Math.abs(x + pw / 2 - w / 2) / (w / 2);
      if (row && mid < 0.45) continue;
      const top = h * (0.34 - mid * 0.22 - row * 0.12);
      c.fillStyle = row ? 'rgba(14,10,19,.5)' : 'rgba(14,10,19,.32)';
      c.fillRect(x, top, pw, h); c.fillRect(x - pw * 0.22, top, pw * 1.44, pw * 0.34); c.fillRect(x - pw * 0.12, top + pw * 0.34, pw * 1.24, pw * 0.16);
    }
  }
  function draw(t) {
    if (!bg) resize();
    if (still) t = 7;
    ctx.globalAlpha = 1; ctx.drawImage(bg, 0, 0);
    for (let i = 0; i < N; i++) {
      const cool = i % 2, sp = 0.025 + rnd(i, 1) * 0.05, u = (rnd(i, 2) + t * sp) % 1;
      const x0 = rnd(i, 3) ** 1.5 * 0.5, x = (cool ? 1 - x0 : x0) + Math.sin(t * (0.4 + rnd(i, 4)) + i) * 0.008;
      const r = (1.2 + rnd(i, 5) * 3.2) * (h / 900) * 1.4;
      ctx.globalAlpha = Math.sin(Math.PI * u) * 0.8;
      ctx.beginPath();
      if (cool) { ctx.arc(x * w, h * (1.02 - u), r * 1.5, 0, 7); ctx.strokeStyle = '#a5e6fb'; ctx.lineWidth = Math.max(1, r * 0.4); ctx.stroke(); }
      else { ctx.arc(x * w, h * (1.02 - u), r, 0, 7); ctx.fillStyle = i % 3 ? '#ffb057' : '#ffe0a0'; ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
  return { resize, draw };
}

const HEART = new Path2D('M0 9C-9 2-12-2-12-6.5A6 6 0 0 1 0-8 6 6 0 0 1 12-6.5C12-2 9 2 0 9Z');
/** The last picture: both of them on a hill under one sky. */
export function drawEnding(canvas, drawCharacter, t) {
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  c.clearRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { c.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t * 0.7 + i * 2.1)); c.fillStyle = '#fff3d9'; const r = 1 + rnd(i, 8) * 2.4; c.fillRect(rnd(i, 6) * W, rnd(i, 7) * H * 0.62, r, r); }
  c.globalAlpha = 1;
  const g = c.createLinearGradient(W * 0.2, 0, W * 0.8, 0); g.addColorStop(0, '#c9562c'); g.addColorStop(0.5, '#5d4468'); g.addColorStop(1, '#2a7fb4');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, H); c.quadraticCurveTo(W / 2, H * 0.5, W, H); c.fill();
  for (let i = 0; i < 7; i++) {
    const u = (i / 7 + t * 0.09) % 1;
    c.save(); c.globalAlpha = Math.sin(Math.PI * u) * 0.9; c.translate(W / 2 + Math.sin(i * 2.4 + t * 0.6) * (30 + u * 130), H * 0.42 - u * H * 0.36); const k = 1 + (i % 3) * 0.6; c.scale(k, k);
    c.fillStyle = i % 2 ? '#ff7d9c' : '#ffc2cf'; c.fill(HEART); c.restore();
  }
  const feet = H * 0.775, hop = Math.abs(Math.sin(t * 2.2)) * 5;
  for (const [who, x, f, k] of [['fire', W / 2 - 58, 1, 0], ['water', W / 2 + 58, -1, 5]]) { c.save(); c.translate(x, feet - Math.abs(hop - k)); c.scale(3.6, 3.6); drawCharacter(c, who, { x: 0, y: 0, vx: 0, vy: 0, face: f, ground: true, t, scale: 1, pose: 'win', door: 0 }); c.restore(); }
}
