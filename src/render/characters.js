// Original vector sprites for the two heroes, "elemental spirits": no outlines, only luminous gradients,
// soft light and living flame and water. Pure canvas 2D, no image files, no shadowBlur or filters.
//
//   drawCharacter(ctx, who, { x, y, vx, vy, face, ground, t, scale, pose, door, st })
//   drawPortrait(ctx, who, cx, cy, size, t)
//
// who  : 'fire' | 'water'
// x, y : feet centre in the caller's units; the figure is about 60 units tall at scale 1
// t    : seconds, drives every animation. Nothing is remembered between calls.
// pose : 'auto' | 'win' | 'dead' | 'push'
// door : 0..1, fades and shrinks the figure as it walks into its door (nothing is drawn at 1)
// st   : optional, seconds since the pose began. 'dead': the burst plays once (0.9 s).
//        'win': steps them back out of their doors over 0.3 s, since a win starts inside the doors.
// Head space: face about 80 wide, eyes at y 4, chin at y 50; HS converts it to world units.

const TAU = Math.PI * 2, HS = 0.30, HEAD_Y = -47;
const { sin, cos, abs, min, max, pow, hypot } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const fract = (v) => v - Math.floor(v);
const rnd = (n) => fract(sin(n * 127.1 + 11.7) * 43758.5453);

// ---- soft light: one cached 64 px falloff sprite per colour --------------------------------------
const sprites = new Map();
function sprite(rgb) {
  let s = sprites.get(rgb);
  if (!s) {
    s = document.createElement('canvas'); s.width = s.height = 64;
    const c = s.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (let i = 0; i <= 8; i++) { const k = i / 8; g.addColorStop(k, `rgba(${rgb},${(pow(1 - k * k, 2)).toFixed(3)})`); }
    c.fillStyle = g; c.fillRect(0, 0, 64, 64); sprites.set(rgb, s);
  }
  return s;
}
function soft(G, x, y, rx, ry, rgb, a, add) {
  const c = G.c; c.globalAlpha = G.a * a;
  if (add) c.globalCompositeOperation = 'lighter';
  c.drawImage(sprite(rgb), x - rx, y - ry, rx * 2, ry * 2);
  c.globalAlpha = G.a; if (add) c.globalCompositeOperation = 'source-over';
}
function stops(g, s) { for (let i = 0; i < s.length; i += 2) g.addColorStop(s[i], s[i + 1]); return g; }
const lin = (G, x0, y0, x1, y1, s) => stops(G.c.createLinearGradient(x0, y0, x1, y1), s);
const rad = (G, x, y, r, s) => stops(G.c.createRadialGradient(x, y, 0, x, y, r), s);

// Tapered ribbon along a centre line. at(u) -> [x, y], w(u) -> half width.
function ribbon(G, at, w, n, fill) {
  const L = [], R = [], c = G.c;
  let p = at(0), a = p;
  for (let i = 0; i <= n; i++) {
    const q = i < n ? at((i + 1) / n) : p, dx = q[0] - a[0], dy = q[1] - a[1], d = hypot(dx, dy) || 1, h = w(i / n);
    L.push(p[0] - dy / d * h, p[1] + dx / d * h); R.push(p[0] + dy / d * h, p[1] - dx / d * h);
    a = p; p = q;
  }
  c.beginPath(); c.moveTo(L[0], L[1]);
  for (let i = 2; i < L.length - 2; i += 2) c.quadraticCurveTo(L[i], L[i + 1], (L[i] + L[i + 2]) / 2, (L[i + 1] + L[i + 3]) / 2);
  c.lineTo(L[L.length - 2], L[L.length - 1]); c.lineTo(R[R.length - 2], R[R.length - 1]);
  for (let i = R.length - 4; i > 0; i -= 2) c.quadraticCurveTo(R[i], R[i + 1], (R[i] + R[i - 2]) / 2, (R[i + 1] + R[i - 1]) / 2);
  c.lineTo(R[0], R[1]); c.closePath(); c.fillStyle = fill; c.fill();
}
const quad = (x0, y0, x1, y1, x2, y2) => (u) => { const v = 1 - u; return [v * v * x0 + 2 * v * u * x1 + u * u * x2, v * v * y0 + 2 * v * u * y1 + u * u * y2]; };
function cubic(x0, y0, x1, y1, x2, y2, x3, y3) {
  return (u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, d = 3 * v * u * u, e = u * u * u; return [a * x0 + b * x1 + d * x2 + e * x3, a * y0 + b * y1 + d * y2 + e * y3]; };
}
// A tongue of flame: rises len from (x, y), leaning by `lean`, swaying more towards the tip.
function lick(G, x, y, len, wd, lean, ph, st) {
  const t = G.t, at = (u) => [x + lean * u * u + sin(t * 7 + ph - u * 4) * len * 0.10 * u, y - len * u * (1 - 0.12 * abs(lean) / (len + 1) * u)];
  const e = at(1);
  ribbon(G, at, (u) => wd * (1 - u) * (0.34 + min(1, u * 3.2) * .62 + 1.5 * u * (1 - u)), 10, lin(G, x, y, e[0], e[1], st));
}
const FL_OUT = [0, 'rgba(255,92,20,0)', .22, 'rgba(255,92,20,.75)', .6, 'rgba(240,60,14,.6)', 1, 'rgba(200,30,10,0)'];
const FL_MID = [0, 'rgba(255,150,40,0)', .25, 'rgba(255,150,40,.95)', .65, 'rgba(255,110,24,.8)', 1, 'rgba(255,70,10,0)'];
const FL_IN = [0, 'rgba(210,60,14,0)', .16, 'rgba(255,120,30,.6)', .4, 'rgba(255,228,140,.95)', .7, 'rgba(255,190,70,.75)', 1, 'rgba(255,140,30,0)'];

// ---- faces ---------------------------------------------------------------------------------------
function facePath(c, who) {
  c.beginPath();
  if (who === 'fire') {
    c.moveTo(-40, -8); c.bezierCurveTo(-42.5, 15, -41, 30, -29, 40.5); c.bezierCurveTo(-19, 48.5, -9, 50, 0, 50);
    c.bezierCurveTo(9, 50, 19, 48.5, 29, 40.5); c.bezierCurveTo(41, 30, 42.5, 15, 40, -8); c.bezierCurveTo(38, -56, -38, -56, -40, -8);
  } else {
    c.moveTo(-36, -8); c.bezierCurveTo(-37.5, 13, -34, 27, -23.5, 38.5); c.bezierCurveTo(-15, 47.5, -7, 51, 0, 51);
    c.bezierCurveTo(7, 51, 15, 47.5, 23.5, 38.5); c.bezierCurveTo(34, 27, 37.5, 13, 36, -8); c.bezierCurveTo(33, -56, -33, -56, -36, -8);
  }
  c.closePath();
}
function eye(G, who, s, x, y, open) {
  const c = G.c, F = who === 'fire', w = F ? 10.2 : 10.8, h = (F ? 7.4 : 7.8) * open;
  c.save(); c.translate(x, y); c.scale(s, 1);                         // +x is now the outer corner
  const dark = F ? '#241009' : '#1c1026';
  if (open < 0.3) {                                                   // blink / happy
    const up = open < 0 ? -7 : 3;
    c.beginPath(); c.moveTo(-w * .95, 1); c.quadraticCurveTo(0, up * 1.5 - 1.5, w, 0); c.quadraticCurveTo(0, up * 1.5 + 2.6, -w * .95, 1); c.fillStyle = dark; c.fill();
    if (!F) { c.beginPath(); c.moveTo(w * .6, -2); c.lineTo(w + 4.5, -4); c.lineTo(w, 1.4); c.fill(); }
    c.restore(); return;
  }
  const tilt = F ? 0 : -1.6;
  const almond = () => { c.beginPath(); c.moveTo(-w, 2); c.bezierCurveTo(-w * .55, -h * 1.12, w * .5, -h * 1.2 + tilt, w, tilt); c.bezierCurveTo(w * .6, h * .95, -w * .4, h * 1.05, -w, 2); c.closePath(); };
  almond(); c.fillStyle = F ? '#fff1de' : '#fbfaff'; c.fill();
  c.save(); almond(); c.clip();
  const ix = (G.look || 0) * s, r = F ? 6.9 : 7.1;
  c.beginPath(); c.arc(ix, -.2, r, 0, TAU);
  c.fillStyle = rad(G, ix, 2.8, 8.6, F ? [0, '#b4622a', .45, '#6a3216', 1, '#1f0c06'] : [0, '#c07d46', .45, '#744224', 1, '#25110c']); c.fill();
  c.beginPath(); c.arc(ix, -.4, 3.2, 0, TAU); c.fillStyle = '#0d0506'; c.fill();
  soft(G, ix, 4.4, 5, 3, F ? '255,150,60' : '120,215,255', .55, true);
  soft(G, 0, -h, w * 1.1, 5, F ? '50,14,6' : '34,14,50', .6);         // lid shadow
  c.restore();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(ix + 2.4 * s, -3, 1.9, 0, TAU); c.fill(); c.globalAlpha = G.a * .7; c.beginPath(); c.arc(ix - 2.6 * s, 2.2, 1, 0, TAU); c.fill(); c.globalAlpha = G.a;
  // upper lash line, thick to the outside
  c.beginPath(); c.moveTo(-w - .4, 2.4); c.bezierCurveTo(-w * .55, -h * 1.12, w * .5, -h * 1.2 + tilt, w + (F ? .8 : 4.6), tilt + (F ? .4 : -2.8));
  c.bezierCurveTo(w * .5, -h * 1.2 + tilt - (F ? 2.6 : 3.4), -w * .6, -h * 1.12 - 2, -w - .4, 2.4); c.fillStyle = dark; c.fill();
  // lid crease
  c.beginPath(); c.moveTo(-w * .8, -h * .95); c.quadraticCurveTo(w * .1, -h * 1.75 + tilt, w * 1.05, -h * .75 + tilt); c.lineWidth = 1.1; c.lineCap = 'round'; c.strokeStyle = F ? 'rgba(112,44,18,.55)' : 'rgba(168,84,84,.45)'; c.stroke();
  c.restore();
}
function head(G, who, ears = true) {
  const c = G.c, F = who === 'fire', lk = G.look || 0, joy = G.joy;
  if (F && ears) for (const s of [-1, 1]) {
    c.beginPath(); c.ellipse(s * 41, 7, 5.6, 9.5, s * .16, 0, TAU); c.fillStyle = rad(G, s * 38, 6, 11, [0, '#d07a42', 1, '#a34315']); c.fill();
  }
  facePath(c, who);
  c.fillStyle = F ? rad(G, 3, 10, 62, [0, '#edb07a', .42, '#d88f56', .72, '#bd6530', 1, '#8f3210'])
    : rad(G, 3, 8, 62, [0, '#ffe3cf', .45, '#fbcfb4', .72, '#eda793', .9, '#b79ac4', 1, '#6fb6ea']);
  c.fill();
  c.save(); facePath(c, who); c.clip();
  // inner light, elemental rim light, hair shadow
  soft(G, 0, -30, 48, 24, F ? '88,26,8' : '190,110,104', F ? .55 : .2);
  soft(G, -36, 22, 13, 34, F ? '255,140,50' : '70,170,235', F ? .5 : .26, true);
  soft(G, 36, 22, 13, 34, F ? '255,120,40' : '60,160,235', F ? .5 : .26, true);
  soft(G, 0, 54, 26, 11, F ? '255,160,70' : '60,150,220', F ? .42 : .22, true);
  soft(G, lk - 2, -16, 24, 13, F ? '255,214,160' : '255,240,226', .4);
  // cheeks
  const cy = joy ? 18 : 20;
  for (const s of [-1, 1]) soft(G, s * 24 + lk, cy, F ? 13 : 14, F ? 9 : 10, F ? '236,84,40' : '255,96,112', F ? .42 : .62);
  for (const s of [-1, 1]) soft(G, s * 23 + lk, cy - 5, 8, 4, F ? '255,214,160' : '255,240,230', .4);
  // eye sockets
  for (const s of [-1, 1]) soft(G, s * 17 + lk, 0, 14, 11, F ? '120,44,16' : '196,104,110', F ? .38 : .25);
  c.restore();
  // nose: a soft light down the bridge, shaded wing and a small shadow
  const nx = lk * 1.5;
  soft(G, nx + 5, 16, 6, 11, F ? '150,62,24' : '214,128,112', .32);
  soft(G, nx - .5, 11, 3.6, 13, F ? '255,222,170' : '255,248,240', .55);
  soft(G, nx, 19.5, F ? 6.4 : 5, F ? 5 : 4.2, F ? '255,206,150' : '255,240,228', .7);
  c.strokeStyle = F ? 'rgba(120,42,14,.75)' : 'rgba(186,88,84,.7)'; c.lineWidth = 1.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(nx - 4.6, 23.2); c.quadraticCurveTo(nx - 2.6, 25.2, nx - .4, 24.4); c.quadraticCurveTo(nx + 2.4, 25.4, nx + 4.8, 23); c.stroke();
  // eyes
  const bl = fract(G.t / 3.7 + (F ? .2 : .1)), open = joy ? -1 : bl > .965 ? .1 : 1;
  for (const s of [-1, 1]) eye(G, who, s, s * 17 + lk, F ? 3.5 : 3, open);
  // brows
  const by = joy ? -3 : 0;
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * 17 + lk, -12.5 + by); c.scale(s, 1); c.beginPath();
    if (F) { c.moveTo(-10.5, -3); c.bezierCurveTo(-4, -5.4, 6, -5.2, 13.5, 1); c.bezierCurveTo(6, -1, -2, -.6, -10.2, 1.6); c.fillStyle = '#26110a'; }
    else { c.moveTo(-10, -2); c.bezierCurveTo(-4, -5.4, 5, -7.4, 14, .2); c.bezierCurveTo(6, -3.6, -1, -2.2, -9.6, 1.4); c.fillStyle = '#2a1a2c'; }
    c.closePath(); c.fill(); c.restore();
  }
  // mouth
  const mx = lk * 1.2, my = 33;
  if (joy) {
    c.beginPath(); c.moveTo(mx - 12, my - 2); c.quadraticCurveTo(mx, my + 1.5, mx + 12, my - 2); c.bezierCurveTo(mx + 9, my + 11, mx - 9, my + 11, mx - 12, my - 2); c.fillStyle = F ? '#6b1c10' : '#8c2540'; c.fill();
    c.beginPath(); c.moveTo(mx - 10, my - 1); c.quadraticCurveTo(mx, my + 2, mx + 10, my - 1); c.quadraticCurveTo(mx, my + 6, mx - 10, my - 1); c.fillStyle = '#fff6ea'; c.fill();
    soft(G, mx, my + 6.5, 5, 2.6, '255,120,100', .8);
  } else {
    const w = F ? 12.5 : 12;
    c.beginPath(); c.moveTo(mx - w + 2, my - .4);                      // upper lip with a soft bow
    c.bezierCurveTo(mx - 6, my - (F ? 1.6 : 3.4), mx - 3, my - (F ? 1.8 : 4), mx, my - (F ? .8 : 2.2)); c.bezierCurveTo(mx + 3, my - (F ? 1.8 : 4), mx + 6, my - (F ? 1.6 : 3.4), mx + w - 2, my - .4);
    c.bezierCurveTo(mx + 6, my + (F ? 7.6 : 8.6), mx - 6, my + (F ? 7.6 : 8.6), mx - w + 2, my - .4); c.closePath();
    c.fillStyle = lin(G, 0, my - 4, 0, my + 7, F ? [0, '#a44a30', .5, '#c96a4c', 1, '#c4663f'] : [0, '#cf5569', .5, '#e8707f', 1, '#ee8d92']); c.fill();
    c.beginPath(); c.moveTo(mx - w, my - 3); c.quadraticCurveTo(mx - 6, my + 1.8, mx, my + 1.6); c.quadraticCurveTo(mx + 6, my + 1.8, mx + w, my - 3);
    c.strokeStyle = F ? '#64210f' : '#92304a'; c.lineWidth = 1.7; c.stroke();
    soft(G, mx - 1, my + 4.2, 4.6, 1.5, '255,255,255', F ? .4 : .6);
    for (const s of [-1, 1]) soft(G, mx + s * (w + 1.4), my - 3, 3, 3, F ? '110,36,12' : '196,92,100', .55);
  }
}

// ---- Ishir's hair: a short charcoal crop whose crown lets go into one swept plume of flame --------
function fireHairBack(G) {
  const c = G.c, wd = G.wind * -30, up = G.lift, t = G.t;
  soft(G, wd * .4, -66, 52, 46, '255,110,30', .42, true);
  c.globalCompositeOperation = 'lighter';
  lick(G, -26, -34, 38 + up, 15, -12 + wd, 0, FL_OUT); lick(G, 27, -36, 36 + up, 14, -6 + wd, 2, FL_OUT);
  lick(G, 14, -46, 54 + up, 17, -10 + wd, 4, FL_OUT); lick(G, -7, -48, 68 + up, 22, -20 + wd, 1, FL_OUT);
  lick(G, -38, -14, 34 + up * .5, 9, -4 + wd * .7, 3, FL_OUT); lick(G, 39, -16, 32 + up * .5, 9, 1 + wd * .7, 5.2, FL_OUT);
  c.globalCompositeOperation = 'source-over';
  lick(G, 20, -46, 34 + up * .8, 12, -8 + wd, 3.2, FL_MID); lick(G, -19, -46, 36 + up * .8, 12, -10 + wd, 5, FL_MID);
  lick(G, 1, -50, 54 + up, 18, -18 + wd, 1.7, FL_MID);
  // the crop itself
  c.beginPath(); c.moveTo(-42, 6); c.bezierCurveTo(-49, -14, -46, -40, -31, -54); c.bezierCurveTo(-18, -66, 20, -67, 33, -53); c.bezierCurveTo(47, -39, 48, -14, 42, 6); c.closePath();
  c.fillStyle = lin(G, 0, -66, 0, -22, [0, 'rgba(255,120,30,0)', .16, 'rgba(206,60,14,.85)', .4, '#5a1a0c', .7, '#26100c', 1, '#1b0d0c']); c.fill();
}
const FRINGE = [ // root x, root y, bend x, bend y, tip x, tip y, half width
  [-30, -52, -47, -36, -42, 7, 8], [31, -52, 48, -36, 42, 7, 8], [-20, -58, -43, -44, -36, -7, 11], [22, -58, 45, -44, 37, -6, 11],
  [-6, -60, -34, -50, -27, -16, 11], [14, -60, 38, -50, 27, -13, 11], [4, -61, -20, -52, -17, -19, 10], [-2, -61, 20, -52, 15, -16, 11], [8, -61, -4, -50, -5, -22, 9], [0, -61, 8, -48, 4.5, -20, 7],
];
const HOTS = [[-32, -40, -38, -22], [-19, -52, -30, -30], [-8, -54, -17, -34], [6, -55, 8, -36], [19, -54, 28, -34], [32, -42, 39, -22]];
function fireHairFront(G) {
  const c = G.c, wd = G.wind * -4, t = G.t;
  FRINGE.forEach((f, i) => {
    const sw = sin(t * 2.6 + i) * .9 + wd * .8;
    ribbon(G, quad(f[0], f[1], f[2], f[3], f[4] + sw, f[5]), (u) => f[6] * pow(1 - u, .75) * (.7 + u), 7, lin(G, f[0], f[1], f[4], f[5], [0, 'rgba(60,20,12,0)', .18, '#2a110c', .7, '#1c0d0b', 1, 'rgba(92,34,16,.85)']));
  });
  c.globalCompositeOperation = 'lighter';
  HOTS.forEach((h, i) => ribbon(G, quad(h[0], h[1], (h[0] + h[2]) / 2 + h[0] * .14, (h[1] + h[3]) / 2, h[2], h[3]), (u) => 1.5 * sin(Math.PI * min(1, u + .08)), 6, lin(G, h[0], h[1], h[2], h[3], [0, `rgba(255,150,50,${.75 + .2 * sin(t * 4 + i * 2)})`, 1, 'rgba(200,40,10,0)'])));
  c.globalCompositeOperation = 'source-over';
  lick(G, -13, -51, 27, 7.5, -7 + G.wind * -14, 2.4, FL_IN); lick(G, 6, -53, 33, 8.5, -8 + G.wind * -16, .6, FL_IN); lick(G, 23, -49, 21, 6, -5 + G.wind * -12, 4.1, FL_IN);
}

// ---- Lia's hair: curls that pour like swirling water ------------------------------------------------
const HAIR_B = [0, '#0a0c26', .42, '#0e1c50', .68, '#17489c', .88, 'rgba(58,160,232,.88)', 1, 'rgba(90,200,255,0)'];
const HAIR_F = [0, '#0c0e28', .42, '#111c4e', .66, '#1a489e', .86, 'rgba(66,174,240,.95)', 1, 'rgba(130,220,255,.15)'];
// side, bulge, end x, end y, half width, phase
const BACK = [[-1, 78, 80, 88, 15, 0], [1, 78, 80, 88, 15, 2], [-1, 66, 58, 112, 16, 1.2], [1, 66, 58, 112, 16, 3.4], [-1, 46, 28, 108, 16, 2.2], [1, 46, 28, 108, 16, 4.4]];
const FRONT = [[-1, 74, 72, 66, 12, 5], [1, 74, 72, 66, 12, 1], [-1, 64, 63, 90, 12, 3], [1, 64, 63, 90, 12, 4], [-1, 52, 47, 82, 10.5, .6], [1, 52, 47, 82, 10.5, 2.6]];
function curl(G, k, front) {
  const [s, b, ex, ey, , ph] = k, W = G.wind * (front ? (s > 0 ? .34 : .7) : 1), t = G.t, L = G.hairLift;
  const base = cubic(s * 1.5, -54, s * 42, front ? -68 : -76, s * (b + 2), front ? 6 : 0, s * ex, ey);
  return (u) => { const p = base(u), g = front ? pow(max(0, (u - .4) / .6), 1.5) : u * u, a = (front ? 7.5 : 8.5) * clamp((u - .12) * 2.4, 0, 1); return [p[0] + s * sin(u * 17 + ph - t * 1.8) * a - W * g * 62, p[1] + cos(u * 17 + ph - t * 1.8) * 3.2 * u - W * g * 22 - L * g * 40]; };
}
function waterHair(G, set, front) {
  const c = G.c;
  if (!front) {
    c.beginPath(); c.moveTo(-40, 34); c.bezierCurveTo(-60, -24, -44, -67, 0, -62); c.bezierCurveTo(44, -67, 60, -24, 40, 34); c.closePath(); c.fillStyle = lin(G, 0, -10, 0, 34, [0, '#0a0c26', .5, '#0c1236', 1, 'rgba(14,30,84,0)']); c.fill();
  }
  for (const k of set) {
    const at = curl(G, k, front), e = at(1), ph = k[5], s = k[0], w0 = k[4], w = (u) => w0 * (front ? .42 + .66 * min(1, u * 1.5) : .7 + .4 * u) * pow(1 - pow(u, 6), .6) * (1 + .2 * sin(u * 34 + ph));
    ribbon(G, at, w, 20, lin(G, 0, -56, e[0] * .4, e[1], front ? HAIR_F : HAIR_B));
    c.globalCompositeOperation = 'lighter';
    if (front) ribbon(G, (u) => { const p = at(.06 + u * .9); return [p[0] - s * w0 * .3, p[1]]; }, (u) => 1 * sin(Math.PI * clamp(u, .02, .98)), 16, lin(G, 0, -50, 0, e[1], [0, 'rgba(84,104,200,.5)', .5, 'rgba(60,140,240,.6)', 1, 'rgba(190,245,255,.9)']));
    // caustic crescents wrap each turn of the curl
    for (let j = 0; j < 7; j++) {
      const u = .24 + j * .108, p = at(u), h = w(u) * .82, d = j % 2 ? s : -s, sh = .6 + .4 * sin(G.t * 2 + j * 1.7 + ph), br = clamp((u - .15) * 1.5, .12, 1);
      ribbon(G, quad(p[0] - d * h, p[1] - 5, p[0] - d * h * .1, p[1] + 6.5, p[0] + d * h, p[1] - 1), (v) => (front ? 1.9 : 1.5) * sin(Math.PI * clamp(v * .9 + .08, 0, 1)), 6, `rgba(${Math.round(60 + 130 * br * u)},${Math.round(110 + 135 * u)},255,${(br * (front ? .75 : .5) * sh).toFixed(2)})`);
    }
    c.globalCompositeOperation = 'source-over';
    // foam: a small curling crest at the tip
    const f = at(.9); soft(G, f[0], f[1], 9, 6, '150,226,255', .55, true);
    ribbon(G, quad(f[0] - s * 7, f[1] - 3, f[0] - s, f[1] + 7, f[0] + s * 8, f[1] - 3), (v) => 1.8 * sin(Math.PI * clamp(v * .94 + .03, 0, 1)), 7, 'rgba(214,246,255,.7)');
    for (let j = 0; j < 2; j++) soft(G, f[0] + (rnd(ph + j) - .5) * 16, f[1] + 5 + rnd(ph * 3 + j) * 5, 2.2, 2.2, '236,252,255', .9);
  }
}
function pendant(G, x, y, r) {
  const c = G.c;
  soft(G, x, y, r * 3.6, r * 3.6, '120,200,255', .5 + .12 * sin(G.t * 3), true);
  c.beginPath(); c.moveTo(x, y - r * 1.9); c.bezierCurveTo(x + r * .4, y - r, x + r, y - r * .4, x + r, y + r * .2); c.arc(x, y + r * .2, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * .4, x - r * .4, y - r, x, y - r * 1.9);
  c.fillStyle = rad(G, x - r * .3, y - r * .2, r * 1.8, [0, '#fff', .5, '#dfeefa', 1, '#8fb0cc']); c.fill();
}
function sparkle(G, x, y, r, a) {
  const c = G.c; c.globalAlpha = G.a * a; c.globalCompositeOperation = 'lighter'; c.fillStyle = '#fff'; c.beginPath();
  for (let i = 0; i < 8; i++) { const q = i * TAU / 8, d = i % 2 ? r * .2 : r; c.lineTo(x + sin(q) * d, y - cos(q) * d); }
  c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = G.a;
}

// ---- bodies (world units, facing +x) -----------------------------------------------------------------
function steps(G) { // feet and hands for the current motion
  const { t, run, air, vy, win, push } = G, p = t * 12.5;
  let f = [[-4.2, 0, 0], [4.2, 0, 0]], h = [[-11.5, -17.5], [11.5, -17.5]], bob = sin(t * 2.4) * .5;
  if (win) { const j = abs(sin(t * 6)); bob = -j * 3; f = [[-4.6, -j * 2.4, 0], [4.6, -j * 2.4, 0]]; h = [[-14.5, -47 + sin(t * 9)], [14.5, -47 - sin(t * 9)]]; }
  else if (air) { f = vy < 0 ? [[-7.5, -2, .6], [3.5, -7, .1]] : [[-5.5, -3, .3], [4.5, -5, -.1]]; h = vy < 0 ? [[-13, -21], [13, -35]] : [[-14, -35], [14, -34]]; }
  else if (run > .08) {
    f = [0, Math.PI].map((o) => [sin(p + o) * 9 * run, -max(0, cos(p + o)) * 6 * run, -min(0, sin(p + o)) * .8 * run]);
    h = [[-3 - sin(p) * 10 * run, -20 - abs(sin(p)) * 2], [3 + sin(p) * 10 * run, -20 - abs(sin(p)) * 2]]; bob = -abs(cos(p)) * 1.8 * run;
  }
  if (push) h = [[13, -25], [14.5, -21]];
  return { f, h, bob };
}
const HEM = [0, '#ffe2a0', .4, '#ffbe58', .72, 'rgba(255,120,30,.85)', 1, 'rgba(236,60,14,0)'];
function fireBody(G, S) {
  const c = G.c, by = S.bob, t = G.t;
  const leg = (f, i) => {
    const hx = i ? 3.6 : -3.6, kx = (hx + f[0]) / 2 + 2 * G.run + (G.air ? 2.5 : 0), at = quad(hx, -15 + by, kx, -9 + by * .5 + f[1] * .5, f[0], f[1] - 2.4);
    ribbon(G, at, (u) => 4 - u * 1.3, 6, lin(G, 0, -16 + by, 0, f[1], [0, '#34120e', .45, '#6a2010', .74, '#e05c18', 1, '#ffc65a']));
    // the foot is a small flame that points the way
    soft(G, f[0] + .5, f[1] - 2, 9, 6.5, '255,130,40', .6, true);
    lick(G, f[0] - 2.4, f[1] - .6, 10, 2.8, -5 - 7 * G.wind, i * 2, FL_MID);
    c.beginPath(); c.moveTo(f[0] - 4, f[1] - 1.6); c.bezierCurveTo(f[0] - 3.4, f[1] - 6, f[0] + 2, f[1] - 5.6, f[0] + 6.6, f[1] - .7); c.quadraticCurveTo(f[0] + 1, f[1] + .5, f[0] - 2.6, f[1]); c.closePath();
    c.fillStyle = rad(G, f[0] + .6, f[1] - 1.8, 6.4, [0, '#fff6cf', .4, '#ffcc58', .8, '#ff8322', 1, '#ee5212']); c.fill();
  };
  const arm = (h, i) => {
    const s = i ? 1 : -1, sx = s * 6.8, sy = -30.6 + by, up = h[1] < -38, mx = (sx + h[0]) / 2 + s * (up ? 3.6 : 2.2), my = (sy + h[1]) / 2 + (up ? 3 : 1.4), at = quad(sx, sy, mx, my, h[0], h[1]);
    if (i) soft(G, mx - 1.6, my + 1, 4, 8, '186,96,36', .5);
    soft(G, h[0], h[1], 6.5, 6.5, '255,140,50', .55, true);
    const e = at(1); c.beginPath(); c.arc(e[0], e[1], 2.9, 0, TAU); c.fillStyle = rad(G, e[0], e[1], 3, [0, '#ffd48c', .6, '#e58c48', 1, '#c85a22']); c.fill();
    ribbon(G, (u) => at(u * .9), (u) => (3.3 - u * .5 + (u > .7 ? (u - .7) * 1.4 : 0)) * pow(min(1, .12 + u * 4), .5), 12, lin(G, sx, sy, h[0], h[1], [0, '#e9c081', .3, '#f8dfa8', .6, '#fff0c6', .84, '#ffb450', 1, '#ff7a22']));
  };
  arm(S.h[0], 0); leg(S.f[0], 0); leg(S.f[1], 1);
  c.save(); c.translate(-G.wind * 2, -13.4 + by); c.scale(1, -1);        // hem: flames spilling downwards
  [[-6.2, 7, 2.6], [-2.4, 9.5, 2.9], [2, 8.4, 2.9], [6, 7, 2.6]].forEach((q, i) => lick(G, q[0], 3.6, q[1] + 1.5 + sin(t * 6 + i * 2), q[2], -G.wind * 6 + q[0] * .16, i * 1.7, HEM));
  c.restore();
  // sweatshirt: a lantern of cream-gold light
  const shirt = () => { c.beginPath(); c.moveTo(-5, -34 + by); c.bezierCurveTo(-9, -33.4 + by, -9.6, -29 + by, -8.6, -23 + by); c.bezierCurveTo(-8.2, -19 + by, -9, -16 + by, -8, -13.4 + by); c.bezierCurveTo(-4, -11.6 + by, 4, -11.6 + by, 8, -13.4 + by); c.bezierCurveTo(9, -16 + by, 8.2, -19 + by, 8.6, -23 + by); c.bezierCurveTo(9.6, -29 + by, 9, -33.4 + by, 5, -34 + by); c.closePath(); };
  shirt(); c.fillStyle = rad(G, 1, -24 + by, 14, [0, '#fff8dc', .45, '#fbe3ac', .78, '#e8b266', 1, '#bf6c28']); c.fill();
  c.save(); shirt(); c.clip();
  soft(G, 0, -11 + by, 12, 4.4, '255,150,50', .7); soft(G, 0, -36 + by, 9, 5.5, '120,50,16', .5);
  soft(G, -5, -20 + by, 1.6, 7, '205,130,60', .45); soft(G, 5.4, -19 + by, 1.4, 6, '205,130,60', .4);
  c.restore();
  c.beginPath(); c.ellipse(0, -33.4 + by, 6.1, 2.9, 0, 0, TAU); c.fillStyle = '#2a120d'; c.fill();       // the black tee under the collar
  c.beginPath(); c.ellipse(0, -33.8 + by, 6.6, 3.6, 0, .12, Math.PI - .12); c.strokeStyle = 'rgba(255,240,196,.95)'; c.lineWidth = 1.1; c.stroke();
  c.beginPath(); c.moveTo(-3.6, -39 + by); c.lineTo(-3.8, -33.6 + by); c.quadraticCurveTo(0, -31.4 + by, 3.8, -33.6 + by); c.lineTo(3.6, -39 + by); c.fillStyle = '#9c4a20'; c.fill();
  arm(S.h[1], 1);
}
function waterBody(G, S) {
  const c = G.c, by = S.bob, t = G.t, tr = -G.wind * 9, lf = G.air ? (G.vy > 0 ? 3 : 0) : 0;
  const leg = (f, i) => {
    const hx = i ? 2.8 : -2.8, at = quad(hx, -14 + by, (hx + f[0]) / 2 + 2 * G.run + (G.air ? 2 : 0), -8 + f[1] * .5, f[0], f[1] - 2);
    ribbon(G, at, (u) => 2.7 - u * .8, 6, lin(G, 0, -14, 0, f[1], [0, 'rgba(30,96,200,.9)', .5, 'rgba(74,180,246,.9)', 1, 'rgba(190,240,255,.95)']));
    soft(G, f[0] + .6, f[1] - 1.6, 7, 4.6, '80,190,255', .55, true);
    c.beginPath(); c.moveTo(f[0] - 2.8, f[1] - 1.4); c.bezierCurveTo(f[0] - 2.4, f[1] - 5, f[0] + 1.4, f[1] - 4.4, f[0] + 5.4, f[1] - .8); c.quadraticCurveTo(f[0] + 1, f[1] + .5, f[0] - 2, f[1]); c.closePath();
    c.fillStyle = rad(G, f[0] + .4, f[1] - 1.8, 5.4, [0, '#fff', .45, '#b8efff', 1, '#3fa6ee']); c.fill();
  };
  const arm = (h, i) => {
    const s = i ? 1 : -1, sx = s * 5.8, sy = -30.8 + by, up = h[1] < -38, at = quad(sx, sy, (sx + h[0]) / 2 + s * (up ? 3.4 : 1.8), (sy + h[1]) / 2 + (up ? 3 : 1.2), h[0] * .94, h[1]);
    ribbon(G, at, (u) => (2.4 - u * .5) * pow(min(1, .12 + u * 4), .5), 12, lin(G, sx, sy, h[0], h[1], [0, '#fcd0b8', .4, '#eec0c0', .72, 'rgba(130,206,246,.95)', 1, 'rgba(150,234,255,.95)']));
    const e = at(1); soft(G, e[0], e[1], 5.4, 5.4, '90,200,255', .55, true); c.beginPath(); c.arc(e[0], e[1], 2.2, 0, TAU); c.fillStyle = rad(G, e[0] - .5, e[1] - .5, 2.6, [0, '#fff', .5, '#b4f0ff', 1, '#58bcf4']); c.fill();
  };
  arm(S.h[0], 0); leg(S.f[0], 0); leg(S.f[1], 1);
  // the skirt: two translucent sheets of falling water with a foam edge
  const skirt = (w, y, ph, st) => {
    c.beginPath(); c.moveTo(-4.6, -23 + by); c.bezierCurveTo(-7, -18 + by, -w + 2 + tr * .4, -13 + by, -w + tr, y - lf);
    const n = 6; for (let i = 0; i < n; i++) { const x0 = lerp(-w + tr, w + tr * .5, i / n), x1 = lerp(-w + tr, w + tr * .5, (i + 1) / n), yy = y + sin(t * 4 + ph + (i + 1) * 1.9) * .9 - lf * abs((i + 1) / n - .5) * 2; c.quadraticCurveTo((x0 + x1) / 2, yy + 3.2, x1, yy); }
    c.bezierCurveTo(w - 2 + tr * .2, -13 + by, 7, -18 + by, 4.6, -23 + by); c.closePath(); c.fillStyle = lin(G, 0, -24 + by, 0, y + 2, st); c.fill();
  };
  skirt(13.5, -5.6, 1, [0, 'rgba(24,70,190,.8)', .5, 'rgba(38,120,226,.7)', .85, 'rgba(90,196,250,.7)', 1, 'rgba(220,250,255,.95)']);
  skirt(11, -8, 3, [0, '#2358cf', .5, 'rgba(48,136,238,.92)', .86, 'rgba(116,214,255,.85)', 1, 'rgba(240,254,255,1)']);
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 2, d = (i - 2) * 4.4 + tr * .7; ribbon(G, quad(x, -21 + by, x * 1.6 + sin(t * 3 + i) * .8, -15 + by, d + sin(t * 3 + i * 2), -8.4), (u) => .6 * sin(Math.PI * clamp(u, .02, .98)), 6, 'rgba(130,220,255,.5)'); }
  c.globalCompositeOperation = 'source-over';
  // shoulders, bodice
  c.beginPath(); c.moveTo(-2.7, -39 + by); c.lineTo(-2.8, -34.4 + by); c.quadraticCurveTo(-7.4, -33 + by, -7.4, -29.6 + by); c.lineTo(7.4, -29.6 + by); c.quadraticCurveTo(7.4, -33 + by, 2.8, -34.4 + by); c.lineTo(2.7, -39 + by); c.closePath();
  c.fillStyle = lin(G, 0, -38 + by, 0, -28 + by, [0, '#d69282', .35, '#fbd0b8', 1, '#ffd9c4']); c.fill();
  c.beginPath(); c.moveTo(-7.4, -31 + by); c.quadraticCurveTo(0, -24.6 + by, 7.4, -31 + by); c.bezierCurveTo(7.6, -27 + by, 5.4, -25 + by, 4.9, -22 + by); c.quadraticCurveTo(0, -20.6 + by, -4.9, -22 + by); c.bezierCurveTo(-5.4, -25 + by, -7.6, -27 + by, -7.4, -31 + by); c.closePath();
  c.fillStyle = rad(G, 1, -26 + by, 9, [0, '#7cc8ff', .5, '#3a86ec', 1, '#1b45b4']); c.fill();
  c.beginPath(); c.moveTo(-7.2, -30.8 + by); c.quadraticCurveTo(0, -24.6 + by, 7.2, -30.8 + by); c.strokeStyle = 'rgba(214,248,255,.9)'; c.lineWidth = .7; c.stroke();
  arm(S.h[1], 1);
}
function motes(G, who, hgt) { // embers rise, drops fall
  const F = who === 'fire', t = G.t;
  for (let i = 0; i < 7; i++) {
    const k = fract(t * (F ? .55 : .5) + rnd(i + 3)), n = i * 7 + Math.floor(t * (F ? .55 : .5) + rnd(i + 3)), q = rnd(n) - .5, x = (q < 0 ? -1 : 1) * ((F ? 13 : 21) + (G.wide || 0) + abs(q) * 14) - G.wind * k * 22, r = (F ? 1.5 : 1.3) * (1 - k * .6), a = sin(k * Math.PI);
    if (F) soft(G, x + sin(t * 4 + i) * 2, -hgt * .55 - k * 38, r * 1.5, r * 1.5, '255,200,90', a, true);
    else { const y = -hgt * .5 + k * 26; soft(G, x, y, r * 2.2, r * 2.2, '90,200,255', a * .6, true); soft(G, x, y, r, r * 1.3, '235,252,255', a); }
  }
}
function heart(G, x, y, r, F) {
  const c = G.c; soft(G, x, y, r * 3, r * 3, F ? '255,120,60' : '90,180,255', .7, true);
  c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.7, y - r * .2, x - r * .9, y - r * 1.35, x, y - r * .45); c.bezierCurveTo(x + r * .9, y - r * 1.35, x + r * 1.7, y - r * .2, x, y + r); c.closePath();
  c.fillStyle = rad(G, x - r * .3, y - r * .3, r * 1.7, F ? [0, '#fff0b8', .5, '#ff9a4a', 1, '#f0442c'] : [0, '#fff', .5, '#9fe2ff', 1, '#4a8cf4']); c.fill();
}

// ---- scratch layer, so a fade treats the figure as one picture instead of showing its overlapping parts
const REACH = 70, HEADROOM = 116, FOOTROOM = 14;
let layer = null;
function faded(ctx, alpha, draw) {
  const m = ctx.getTransform(), px = hypot(m.a, m.b) || 1, w = Math.ceil(REACH * 2 * px), h = Math.ceil((HEADROOM + FOOTROOM) * px);
  if (!layer) layer = document.createElement('canvas');
  if (layer.width < w || layer.height < h) { layer.width = max(w, layer.width); layer.height = max(h, layer.height); }
  const g = layer.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w + 2, h + 2); g.setTransform(px, 0, 0, px, REACH * px, HEADROOM * px);
  g.save(); draw(g); g.restore();
  ctx.save(); ctx.globalAlpha *= alpha; ctx.drawImage(layer, 0, 0, w, h, -REACH, -HEADROOM, w / px, h / px); ctx.restore();
}

function figure(c, who, o) { // feet at 0,0, facing +x
  const { vx, vy, ground, t, pose, st } = o, F = who === 'fire', win = pose === 'win';
  const run = clamp(abs(vx) / 3.2, 0, 1), air = !ground && !win;
  const G = { c, a: c.globalAlpha, t: t + (F ? 0 : 1.3), run: air || win ? 0 : run, wind: win ? 0 : clamp(abs(vx) / 3.6, 0, 1), air, vy, win, joy: win, push: pose === 'push', look: 1.5 + run * (F ? 2.5 : .8), lift: air ? clamp(vy * 3, -10, 22) : 0, hairLift: air ? clamp(vy / 6, -.25, 1) : win ? .12 * sin(t * 12) : 0 };
  if (!air) soft(G, 0, 0, 17, 3.4, F ? '255,120,40' : '60,170,255', .5, true);
  soft(G, 0, -34, 44, 48, F ? '255,110,36' : '50,150,255', .32, true);
  const S = steps(G), lean = G.push ? .16 : G.run * .1 + (air ? .05 : 0), hy = HEAD_Y + S.bob * 1.15;
  c.rotate(lean);
  const H = (fn) => { c.save(); c.translate(G.run * 1.2, hy); c.rotate(win ? sin(t * 6) * .05 : -lean * .5 + sin(t * 1.6) * .015); c.scale(HS, HS); fn(); c.restore(); };
  if (F) { H(() => fireHairBack(G)); fireBody(G, S); H(() => { head(G, who); fireHairFront(G); }); }
  else {
    H(() => waterHair(G, BACK, false)); waterBody(G, S); H(() => { head(G, who); waterHair(G, FRONT, true); });
    const by = S.bob; c.strokeStyle = 'rgba(232,244,255,.9)'; c.lineWidth = .45; c.beginPath(); c.moveTo(-3.2, -33.4 + by); c.lineTo(.2, -29.4 + by); c.lineTo(3.6, -33.4 + by); c.stroke(); pendant(G, .2, -27.8 + by, 1.15);
    sparkle(G, 1, -28.8 + by, 1.6, .5 + .4 * sin(t * 3));
  }
  motes(G, who, 60);
  if (win) heart(G, 0, -86 - sin(t * 3) * 1.5, 4.2 * (st === undefined ? 1 : clamp(st / .4, .01, 1)), F);
}

function burst(c, who, st) { // back to sparks, or to spray
  const F = who === 'fire', k = clamp(st === undefined ? .35 : st / .9, 0, 1), n = 16, G = { c, a: c.globalAlpha * (1 - k * k), t: 0 };
  for (let i = 0; i < n; i++) {
    const q = i / n * TAU + rnd(i), r = 5 + k * (16 + 18 * rnd(i + 9)), px = cos(q) * r, py = -24 + sin(q) * r * .9 + (F ? -k * 14 : k * k * 18), s = (9 - k * 5) * (.6 + rnd(i + 4) * .6);
    soft(G, px, py, s * 1.7, s * 1.7, F ? '255,100,30' : '50,150,255', .6, true); soft(G, px, py, s * .8, s * .8, F ? '255,220,130' : '220,248,255', .9);
  }
}

export function drawCharacter(ctx, who, opts) {
  const o = { x: 0, y: 0, vx: 0, vy: 0, ground: true, t: 0, scale: 1, pose: 'auto', door: 0, ...opts }, face = o.face < 0 ? -1 : 1;
  const door = clamp(o.pose === 'win' ? (o.st === undefined ? 0 : o.door * (1 - clamp(o.st / .3, 0, 1))) : o.door, 0, 1);
  if (door >= 1) return;
  const s = o.scale * (1 - .3 * door);
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s, s);
  if (o.pose === 'dead') {
    if (o.st !== undefined && o.st < .14) {       // last flash of the figure before the burst covers it
      const k = o.st / .14;
      ctx.save(); ctx.scale(1 + k * .15, 1 - k * .3); faded(ctx, 1 - k, (g) => { g.scale(face, 1); figure(g, who, { ...o, pose: 'auto', vx: 0, vy: 4, ground: false }); }); ctx.restore();
    }
    burst(ctx, who, o.st);
  } else if (door > .001) faded(ctx, 1 - pow(door, 1.5), (g) => { g.scale(face, 1); figure(g, who, o); });
  else { ctx.scale(face, 1); figure(ctx, who, o); }
  ctx.restore();
}

// Bust inside a size x size box centred on cx, cy. No background; the lower edge fades out.
export function drawPortrait(ctx, who, cx, cy, size, t = 0) {
  const F = who === 'fire', k = size / 196, G = { c: ctx, a: ctx.globalAlpha, t: t + (F ? 0 : 1.3), wind: 0, look: 0, lift: 0, hairLift: 0, joy: false };
  ctx.save(); ctx.translate(cx, cy + size * (F ? .03 : -.12)); ctx.scale(k, k);
  soft(G, 0, 0, 104, 104, F ? '255,110,36' : '50,150,255', .34, true);
  if (F) {
    fireHairBack(G);
    ctx.beginPath(); ctx.moveTo(-17, 34); ctx.lineTo(-19, 66); ctx.lineTo(19, 66); ctx.lineTo(17, 34); ctx.fillStyle = lin(G, 0, 40, 0, 66, [0, '#8a3a16', 1, '#c06a34']); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-26, 57); ctx.bezierCurveTo(-52, 61, -72, 68, -80, 94); ctx.lineTo(80, 94); ctx.bezierCurveTo(72, 68, 52, 61, 26, 57); ctx.quadraticCurveTo(0, 82, -26, 57); ctx.closePath();
    ctx.fillStyle = lin(G, 0, 57, 0, 94, [0, '#fff0c4', .4, '#f4cf8a', .72, 'rgba(236,140,56,.8)', 1, 'rgba(255,90,20,0)']); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-24, 55); ctx.quadraticCurveTo(0, 82, 24, 55); ctx.lineTo(18, 53); ctx.quadraticCurveTo(0, 68, -18, 53); ctx.closePath(); ctx.fillStyle = '#25100c'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-28, 58); ctx.quadraticCurveTo(0, 88, 28, 58); ctx.strokeStyle = 'rgba(196,122,54,.7)'; ctx.lineWidth = 1.6; ctx.stroke();
    head(G, who); fireHairFront(G);
  } else {
    waterHair(G, BACK, false);
    ctx.beginPath(); ctx.moveTo(-13, 34); ctx.bezierCurveTo(-13, 60, -20, 63, -52, 72); ctx.lineTo(-52, 80); ctx.quadraticCurveTo(0, 118, 52, 80); ctx.lineTo(52, 72); ctx.bezierCurveTo(20, 63, 13, 60, 13, 34); ctx.closePath();
    ctx.fillStyle = rad(G, 0, 66, 54, [0, '#ffdcc8', .45, '#fbcdb6', .75, 'rgba(206,176,204,.9)', 1, 'rgba(110,190,250,0)']); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-50, 80); ctx.quadraticCurveTo(0, 116, 50, 80); ctx.quadraticCurveTo(44, 108, 0, 122); ctx.quadraticCurveTo(-44, 108, -50, 80); ctx.closePath(); ctx.fillStyle = rad(G, 0, 72, 52, [0, '#5aa8fa', .4, '#3a82ea', .68, 'rgba(38,96,214,.7)', 1, 'rgba(40,120,240,0)']); ctx.fill();
    soft(G, 0, 50, 22, 12, '150,70,84', .5); head(G, who); waterHair(G, FRONT, true);
    ctx.strokeStyle = 'rgba(232,244,255,.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-17, 62); ctx.quadraticCurveTo(-8, 78, 0, 82); ctx.quadraticCurveTo(8, 78, 17, 62); ctx.stroke(); pendant(G, 0, 89, 4); sparkle(G, 2.4, 86, 8, .6 + .4 * sin(t * 3));
  }
  G.wide = F ? 13 : 9; ctx.scale(1.9, 1.9); ctx.translate(0, 42); motes(G, who, 60);
  ctx.restore();
}
