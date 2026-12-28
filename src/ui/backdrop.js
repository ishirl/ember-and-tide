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
function stars(c, W, H, t, n, low) {
  for (let i = 0; i < n; i++) { c.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t * 0.7 + i * 2.1)); c.fillStyle = '#fff3d9'; const r = 1 + rnd(i, 8) * 2.4; c.fillRect(rnd(i, 6) * W, rnd(i, 7) * H * low, r, r); }
  c.globalAlpha = 1;
}
const drawPair = (c, drawCharacter, t, x, feet, apart, k) => {
  const hop = Math.abs(Math.sin(t * 2.2)) * 5;
  for (const [who, dx, f, off] of [['fire', -apart, 1, 0], ['water', apart, -1, 5]]) { c.save(); c.translate(x + dx, feet - Math.abs(hop - off)); c.scale(k, k); drawCharacter(c, who, { x: 0, y: 0, vx: 0, vy: 0, face: f, ground: true, t, scale: 1, pose: 'win', door: 0 }); c.restore(); }
};
function skyLantern(c, x, y, k, warm, lit) {
  c.save(); c.translate(x, y); c.scale(k, k);
  const g = c.createRadialGradient(0, 2, 2, 0, 2, 46); g.addColorStop(0, warm ? 'rgba(255,176,84,.55)' : 'rgba(110,214,246,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalAlpha = lit; c.fillStyle = g; c.fillRect(-46, -44, 92, 92);
  c.fillStyle = warm ? '#ffb45e' : '#7fd8f2'; c.beginPath(); c.moveTo(-11, 14); c.bezierCurveTo(-20, -4, -15, -21, 0, -21); c.bezierCurveTo(15, -21, 20, -4, 11, 14); c.closePath(); c.fill();
  c.fillStyle = warm ? '#fff0c4' : '#e9fbff'; c.beginPath(); c.ellipse(0, 6, 7, 9, 0, 0, 7); c.fill();
  c.fillStyle = warm ? '#8f3416' : '#17547f'; c.fillRect(-11, 13, 22, 3.5);
  c.restore();
}
/** The end of chapter 2: the top of the temple, every lantern in the sky, fire and water rising into one arch. */
export function drawGrandEnding(canvas, drawCharacter, t) {
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, M = W / 2, top = H * 0.8;
  c.clearRect(0, 0, W, H);
  stars(c, W, H, t, 130, 0.8);
  // two ribbons that start on either side and meet over the pair
  c.lineCap = 'round';
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) {
    const sway = Math.sin(t * 0.5 + k * 0.6) * 12, peak = H * (0.06 + k * 0.035);
    const g = c.createLinearGradient(M + s * W * 0.46, 0, M, 0), hue = s < 0 ? '255,146,66' : '85,196,230';
    g.addColorStop(0, `rgba(${hue},0)`); g.addColorStop(0.35, `rgba(${hue},${0.42 - k * 0.045})`); g.addColorStop(1, `rgba(255,214,190,${0.5 - k * 0.05})`);
    c.strokeStyle = g; c.lineWidth = 9 - k; c.beginPath(); c.moveTo(M + s * W * 0.47, H * 0.95);
    c.bezierCurveTo(M + s * W * 0.42, H * 0.3 + sway, M + s * W * 0.2, peak + sway * 0.5, M, peak + 8); c.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const far = rnd(i, 11), u = (rnd(i, 12) + t * (0.012 + 0.016 * (1 - far))) % 1;
    let x = W * (0.04 + rnd(i, 13) * 0.92); if (Math.abs(x - M) < W * 0.13) x += x < M ? -W * 0.13 : W * 0.13;
    skyLantern(c, x + Math.sin(t * 0.4 + i * 1.7) * 10, H * (1 - u), 1.25 - far * 0.85, x < M, Math.min(1, Math.sin(Math.PI * u) * 1.7) * (1 - far * 0.45));
  }
  // the stepped summit
  const g = c.createLinearGradient(W * 0.2, 0, W * 0.8, 0); g.addColorStop(0, '#a84524'); g.addColorStop(0.5, '#6a4d75'); g.addColorStop(1, '#23699a');
  [[0.13, 0], [0.24, 0.075], [0.37, 0.145]].forEach(([w, dy]) => {
    const y = top + H * dy; c.fillStyle = g; c.fillRect(M - W * w, y, W * w * 2, H - y);
    c.fillStyle = '#f4e3cd'; c.globalAlpha = 0.75; c.fillRect(M - W * w, y, W * w * 2, 5); c.globalAlpha = 0.22; c.fillStyle = '#0c0811'; c.fillRect(M - W * w, y + H * 0.07, W * w * 2, 5); c.globalAlpha = 1;
  });
  // one heart above them, beating
  const beat = 1 + 0.07 * Math.max(0, Math.sin(t * 4.2)) ** 3, halo = c.createRadialGradient(M, H * 0.22, 4, M, H * 0.22, 130);
  halo.addColorStop(0, 'rgba(255,150,170,.6)'); halo.addColorStop(1, 'rgba(255,150,170,0)'); c.fillStyle = halo; c.fillRect(M - 130, H * 0.22 - 130, 260, 260);
  c.save(); c.translate(M, H * 0.22); c.scale(4.6 * beat, 4.6 * beat);
  const hg = c.createLinearGradient(-9, 0, 9, 0); hg.addColorStop(0, '#ff9a45'); hg.addColorStop(0.5, '#ff7d9c'); hg.addColorStop(1, '#55c4e6'); c.fillStyle = hg; c.fill(HEART); c.restore();
  drawPair(c, drawCharacter, t, M, top + 2, 88, 4);
}
/** The end of chapter 1: both of them on a hill under one sky. */
export function drawEnding(canvas, drawCharacter, t) {
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  c.clearRect(0, 0, W, H);
  stars(c, W, H, t, 60, 0.62);
  const g = c.createLinearGradient(W * 0.2, 0, W * 0.8, 0); g.addColorStop(0, '#c9562c'); g.addColorStop(0.5, '#5d4468'); g.addColorStop(1, '#2a7fb4');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, H); c.quadraticCurveTo(W / 2, H * 0.5, W, H); c.fill();
  for (let i = 0; i < 7; i++) {
    const u = (i / 7 + t * 0.09) % 1;
    c.save(); c.globalAlpha = Math.sin(Math.PI * u) * 0.9; c.translate(W / 2 + Math.sin(i * 2.4 + t * 0.6) * (30 + u * 130), H * 0.42 - u * H * 0.36); const k = 1 + (i % 3) * 0.6; c.scale(k, k);
    c.fillStyle = i % 2 ? '#ff7d9c' : '#ffc2cf'; c.fill(HEART); c.restore();
  }
  drawPair(c, drawCharacter, t, W / 2, H * 0.775, 78, 3.6);
}
