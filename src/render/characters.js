// Original vector sprites for the two heroes. Pure canvas 2D, no image files.
//
//   drawCharacter(ctx, who, { x, y, vx, vy, face, ground, t, scale, pose, door, st })
//   drawPortrait(ctx, who, cx, cy, size, t)
//
// who  : 'fire' | 'water'
// x, y : feet centre in the caller's units; the figure is about 60 units tall at scale 1
// t    : seconds, drives every animation. Nothing is remembered between calls.
// pose : 'auto' | 'win' | 'dead' | 'push'
// door : 0..1, fades and shrinks the figure as it walks into its door (nothing is drawn at 1).
//        Ignored by 'win', so both step back out to cheer.
// st   : optional, seconds since the pose began. 'dead': the poof plays once (0.9 s, includes its own
//        fade); without st a steady puff is drawn. 'win': eases them out of the door over 0.3 s.

const TAU = Math.PI * 2;
const HS = 0.36;          // head units -> world units
const HEAD_Y = -39;       // head centre above the feet
const sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const fract = (v) => v - Math.floor(v);
const rnd = (n) => fract(sin(n * 127.1 + 11.7) * 43758.5453);

const PAL = {
  fire: {
    skin: '#cf9468', skinHi: '#e0aa7e', skinLo: '#ad7049', line: '#3b1a12', soft: '#8a4e33',
    brow: '#1e130f', iris: '#3f2316', irisHi: '#7a4526', lid: '#24130e',
    lip: '#b9604f', lipHi: '#d98573', mouth: '#6b2a22', blush: ['rgba(224,84,56,.50)', 'rgba(224,84,56,.36)', 'rgba(224,84,56,0)'], rim: '#ff8a2b',
    glow: ['rgba(255,140,40,.42)', 'rgba(255,90,20,.16)', 'rgba(255,80,10,0)'],
  },
  water: {
    skin: '#f6cdae', skinHi: '#ffdfc6', skinLo: '#e0a583', line: '#221a35', soft: '#b87358',
    brow: '#20161b', iris: '#5d3824', irisHi: '#a56c42', lid: '#1a1220',
    lip: '#d9606f', lipHi: '#f29aa1', mouth: '#9c3547', blush: ['rgba(243,92,104,.50)', 'rgba(243,92,104,.36)', 'rgba(243,92,104,0)'], rim: '#4fd0ff',
    glow: ['rgba(70,190,255,.40)', 'rgba(40,140,255,.15)', 'rgba(30,120,255,0)'],
  },
};

// ---- cached gradients -------------------------------------------------------------------------
const grads = new Map();
function lin(ctx, key, x0, y0, x1, y1, stops) {
  let g = grads.get(key);
  if (!g) {
    g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
    grads.set(key, g);
  }
  return g;
}
function rad(ctx, key, r, cols) {
  let g = grads.get(key);
  if (!g) {
    g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c));
    grads.set(key, g);
  }
  return g;
}

// ---- small drawing helpers --------------------------------------------------------------------
// Q is per-call drawing context: { ctx, P (palette), rim (true = rim-light pass), px (screen px per
// local unit), fine (draw small details) }.
function ink(Q, fill, lw, line) {          // finish the current path as a big outlined shape
  const c = Q.ctx;
  c.lineJoin = 'round';
  if (Q.rim) { c.strokeStyle = Q.P.rim; c.lineWidth = lw * 2 + Q.rimW; c.stroke(); return; }
  if (lw) { c.strokeStyle = line || Q.P.line; c.lineWidth = lw * 2; c.stroke(); }
  c.fillStyle = fill; c.fill();
}
function line(c, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function oval(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); }
function smooth(c, p, move = true) {       // open smooth curve through midpoints, p = [x,y,...]
  if (move) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]);
  const n = p.length;
  for (let i = 2; i < n - 2; i += 2) c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
  c.lineTo(p[n - 2], p[n - 1]);
}
function heart(c, x, y, r, col, hi) {
  c.beginPath(); c.moveTo(x, y + r);
  c.bezierCurveTo(x - r * 1.7, y - r * .2, x - r * .9, y - r * 1.35, x, y - r * .45);
  c.bezierCurveTo(x + r * .9, y - r * 1.35, x + r * 1.7, y - r * .2, x, y + r);
  c.closePath(); c.fillStyle = col; c.fill();
  if (hi) dot(c, x - r * .48, y - r * .42, r * .2, hi);
}
function drop(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y - r * 1.9);
  c.bezierCurveTo(x + r * .4, y - r, x + r, y - r * .5, x + r, y + r * .1);
  c.arc(x, y + r * .1, r, 0, Math.PI);
  c.bezierCurveTo(x - r, y - r * .5, x - r * .4, y - r, x, y - r * 1.9);
  c.closePath();
}

// ---- faces (head space: centre 0,0, chin about y 44, crown about y -60) -------------------------
function facePath(c, who) {
  c.beginPath();
  if (who === 'fire') {
    c.moveTo(-42, -14);
    c.bezierCurveTo(-43.5, 8, -41, 25, -29, 35.5);
    c.bezierCurveTo(-18, 45.5, 18, 45.5, 29, 35.5);
    c.bezierCurveTo(41, 25, 43.5, 8, 42, -14);
    c.bezierCurveTo(40, -58, -40, -58, -42, -14);
  } else {
    c.moveTo(-37.5, -12);
    c.bezierCurveTo(-39, 11, -34, 27, -19, 38);
    c.bezierCurveTo(-9, 45.5, 9, 45.5, 19, 38);
    c.bezierCurveTo(34, 27, 39, 11, 37.5, -12);
    c.bezierCurveTo(36, -60, -36, -60, -37.5, -12);
  }
  c.closePath();
}

// mood: 'soft' | 'happy' | 'wide' | 'push';  open: 1 = eyes open, 0 = shut
function features(Q, who, { turn, open, mood, eye }) {
  const { ctx: c, P, fine } = Q;
  const fire = who === 'fire';
  const far = turn > 0 ? 1 : -1;
  const lwMin = 1.15 / Q.px;

  // cheeks
  c.fillStyle = rad(c, 'bl' + who, 12, P.blush);
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * (fire ? 26 : 23.5) + turn * .8, 18.5); c.scale(1, .72); c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.fill(); c.restore();
  }

  // eyes
  const ex = fire ? 18.5 : 17, ey = 5;
  for (const s of [-1, 1]) {
    const k = (s === far ? 1 - abs(turn) * .014 : 1) * eye;
    c.save();
    c.translate(s * ex + turn, ey);
    c.scale(s * k, eye);                    // +x now points to the outer corner
    if (mood === 'happy') {
      c.beginPath(); c.moveTo(-8, 3); c.quadraticCurveTo(0, -8.5, 8.5, 3);
      line(c, P.lid, max(3.4, lwMin * 1.5 / eye));
      if (!fire) { c.beginPath(); c.moveTo(8, 2.4); c.lineTo(11.5, -.4); line(c, P.lid, max(2, lwMin)); }
    } else if (open < .25) {
      c.beginPath(); c.moveTo(-8, 1.5); c.quadraticCurveTo(0, 5.5, 8.5, 1);
      line(c, P.lid, max(3, lwMin * 1.4 / eye));
      if (!fire) { c.beginPath(); c.moveTo(8, 1.4); c.lineTo(11.5, .4); line(c, P.lid, max(2, lwMin)); }
    } else {
      const h = (mood === 'wide' ? 1.14 : 1) * lerp(.35, 1, open);
      const top = (fire ? -7.5 : -8.8) * h, bot = 8.4 * h;
      c.beginPath();
      c.moveTo(-8.6, 1.5);
      if (fire) { c.bezierCurveTo(-7, top - .4, 5.5, top - 1.6, 9.2, -.8); c.bezierCurveTo(7.5, bot, -5, bot + 1, -8.6, 1.5); }
      else { c.bezierCurveTo(-6.5, top - 1, 4.5, top - 2.6, 9.6, -2.2); c.bezierCurveTo(8, bot - .4, -4.5, bot + 1.2, -8.6, 1.5); }
      c.closePath();
      c.fillStyle = '#fffaf4'; c.fill();
      c.save(); c.clip();
      const lx = s * (turn > 0 ? 1.4 : 0);  // look where we are heading
      dot(c, lx, -.4, 7.1, fire ? '#22120c' : '#2c180f');
      if (fine) {
        dot(c, lx, .1, 6.1, P.iris);
        c.fillStyle = P.irisHi; oval(c, lx, 3, 4, 2.6); c.fill();
        dot(c, lx, -.4, 3.4, '#140a08');
      }
      dot(c, lx - s * 2.4, -3, fine ? 2 : 2.4, '#fff');
      if (fine) dot(c, lx + s * 2.6, 2.6, 1, 'rgba(255,255,255,.75)');
      c.fillStyle = 'rgba(60,25,30,.18)'; c.fillRect(-10, top - 3, 20, 4.2);
      c.restore();
      // lash line
      c.beginPath(); c.moveTo(-8.8, 1.8);
      if (fire) { c.bezierCurveTo(-7, top - .4, 5.5, top - 1.6, 9.8, -.2); line(c, P.lid, max(2.3, lwMin / eye)); }
      else {
        c.bezierCurveTo(-6.5, top - 1, 4.5, top - 2.6, 9.6, -2.2); c.lineTo(13, -5);
        line(c, P.lid, max(2.7, lwMin / eye));
        if (fine) { c.beginPath(); c.moveTo(7.2, -5.4); c.lineTo(10, -8.6); line(c, P.lid, 1.5); }
      }
      if (fine) {
        c.beginPath(); c.moveTo(-4, 6.9 * h); c.quadraticCurveTo(1.5, 8.6 * h, 6.8, 4.6 * h);
        line(c, fire ? 'rgba(110,55,35,.55)' : 'rgba(120,60,55,.45)', .9);
        c.beginPath(); c.moveTo(-6, top - 1.6); c.quadraticCurveTo(1, top - 5.2, 8.4, top + 1.6);
        line(c, P.skinLo, 1.3);
      }
    }
    c.restore();
  }

  // brows: his are thick and straight, hers slim-tailed and arched
  const lift = mood === 'wide' ? -3 : mood === 'happy' ? -2.5 : mood === 'push' ? 1.5 : 0;
  const tilt = mood === 'push' ? 2.2 : 0;
  c.fillStyle = P.brow;
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * (fire ? 19 : 17.5) + turn * .95, (fire ? -11.5 : -10.5) + lift); c.scale(s, 1);
    c.beginPath();
    if (fire) {
      c.moveTo(-12, -1.6 + tilt); c.quadraticCurveTo(-12.6, 2.6 + tilt, -10.5, 3.2 + tilt);
      c.quadraticCurveTo(0, 1.4, 7, 1); c.quadraticCurveTo(11.5, 1.6, 14, 5.4);
      c.quadraticCurveTo(12.5, -2.6, 6.5, -4.4); c.quadraticCurveTo(-2, -5, -12, -1.6 + tilt);
    } else {
      c.moveTo(-10.5, -1.4 + tilt); c.quadraticCurveTo(-11.4, 1.6 + tilt, -9.6, 2.1 + tilt);
      c.quadraticCurveTo(-1, -1.3, 5, -1.7); c.quadraticCurveTo(10.5, -1, 15, 4);
      c.quadraticCurveTo(11, -4.2, 5, -5.5); c.quadraticCurveTo(-3, -5.4, -10.5, -1.4 + tilt);
    }
    c.closePath(); c.fill(); c.restore();
  }

  // nose
  const nx = turn * 1.35;
  if (fire) {
    c.beginPath(); c.moveTo(nx - 7.4, 16.4); c.quadraticCurveTo(nx - 8.6, 21.4, nx - 3.4, 21);
    c.quadraticCurveTo(nx, 23.8, nx + 3.4, 21); c.quadraticCurveTo(nx + 8.6, 21.4, nx + 7.4, 16.4);
    line(c, P.soft, max(1.7, lwMin * .8));
    if (fine) { c.fillStyle = 'rgba(255,214,170,.5)'; oval(c, nx - .6, 14.5, 2.4, 3.6); c.fill(); }
  } else {
    c.beginPath(); c.moveTo(nx - 4, 18.6); c.quadraticCurveTo(nx - 3.4, 21, nx, 20.8); c.quadraticCurveTo(nx + 3.4, 21, nx + 4, 18.6);
    line(c, P.soft, max(1.5, lwMin * .7));
    if (fine) { c.fillStyle = 'rgba(255,240,225,.75)'; oval(c, nx - .4, 14.6, 1.8, 3.6); c.fill(); }
  }

  // mouth
  const mx = turn * 1.1, my = fire ? 29.5 : 29;
  if (mood === 'happy') {
    c.beginPath(); c.moveTo(mx - 10.5, my - 2); c.quadraticCurveTo(mx, my + .5, mx + 10.5, my - 2);
    c.quadraticCurveTo(mx + 7, my + 9.5, mx, my + 9.5); c.quadraticCurveTo(mx - 7, my + 9.5, mx - 10.5, my - 2); c.closePath();
    c.fillStyle = '#6d1f2a'; c.fill();
    c.save(); c.clip(); c.fillStyle = '#fff'; c.fillRect(mx - 11, my - 3, 22, 4.4);
    c.fillStyle = '#e8717a'; oval(c, mx, my + 9.5, 6, 3.6); c.fill(); c.restore();
    c.beginPath(); c.moveTo(mx - 10.5, my - 2); c.quadraticCurveTo(mx, my + .5, mx + 10.5, my - 2);
    c.quadraticCurveTo(mx + 7, my + 9.5, mx, my + 9.5); c.quadraticCurveTo(mx - 7, my + 9.5, mx - 10.5, my - 2);
    line(c, fire ? P.mouth : P.lip, max(1.8, lwMin * .8));
  } else if (mood === 'wide') {
    c.fillStyle = P.mouth; oval(c, mx, my + 1.6, 4.2, 4.8); c.fill();
  } else if (fire) {
    c.beginPath(); c.moveTo(mx - 10, my + .6); c.quadraticCurveTo(mx, my + 14.2, mx + 10, my + .6);
    c.quadraticCurveTo(mx, my + 4, mx - 10, my + .6); c.fillStyle = P.lip; c.fill();
    if (fine) { c.fillStyle = P.lipHi; oval(c, mx - 1, my + 5.7, 4.2, 1.1); c.fill(); }
    c.beginPath(); c.moveTo(mx - 15, my - 2.6); c.quadraticCurveTo(mx, my + 7.4, mx + 15, my - 2.6);
    line(c, P.mouth, max(2, lwMin));
    c.beginPath(); c.moveTo(mx - 16.6, my - 5); c.quadraticCurveTo(mx - 17, my - 2, mx - 14, my - 1);
    c.moveTo(mx + 16.6, my - 5); c.quadraticCurveTo(mx + 17, my - 2, mx + 14, my - 1);
    line(c, P.soft, max(1.6, lwMin * .7));
  } else {
    c.beginPath(); c.moveTo(mx - 12.5, my - 2.2);
    c.bezierCurveTo(mx - 7.5, my - 1.4, mx - 3.8, my - 2.6, mx, my - .6);
    c.bezierCurveTo(mx + 3.8, my - 2.6, mx + 7.5, my - 1.4, mx + 12.5, my - 2.2);
    c.bezierCurveTo(mx + 7.5, my + 9.8, mx - 7.5, my + 9.8, mx - 12.5, my - 2.2);
    c.fillStyle = P.lip; c.fill();
    if (fine) { c.fillStyle = P.lipHi; oval(c, mx - .5, my + 4.9, 4.2, 1.2); c.fill(); }
    c.beginPath(); c.moveTo(mx - 14.4, my - 4); c.quadraticCurveTo(mx - 12, my - 1.8, mx - 9, my - .4);
    c.quadraticCurveTo(mx, my + 4.4, mx + 9, my - .4); c.quadraticCurveTo(mx + 12, my - 1.8, mx + 14.4, my - 4);
    line(c, P.mouth, max(1.5, lwMin * .9));
  }
}

// ---- his hair: dark textured crop that burns at the top ----------------------------------------
function flame(c, t, n, W, H, seed, lean, lift) {
  // tongues standing on the skull arc, left temple to right temple
  const a0 = 3.36, a1 = 6.06;
  c.beginPath();
  c.moveTo(cos(a0) * W, -14 + sin(a0) * 40);
  for (let i = 0; i < n; i++) {
    const m = (i + .5) / n, bell = .42 + .58 * sin(Math.PI * m);
    const aM = lerp(a0, a1, m), aE = lerp(a0, a1, (i + 1) / n);
    const aS = lerp(a0, a1, i / n);
    const h = H * bell * (1 + .2 * sin(t * 8.5 + i * 2.4 + seed) + .1 * sin(t * 14 + i * 4.1 + seed)) * (.82 + .36 * rnd(i + seed)) * (1 + clamp(lift, -.55, .8) * .7);
    const sway = 4 * sin(t * 6 + i * 1.7 + seed) - lean * h * .55;
    const bx = cos(aM) * W, by = -14 + sin(aM) * 44;
    const sx = cos(aS) * W, sy = -14 + sin(aS) * 44, xe = cos(aE) * W, ye = -14 + sin(aE) * 44;
    const tx = bx * 1.06 + sway, ty = by - h;
    const v = i < n - 1 ? .26 * h : 0;
    c.bezierCurveTo(sx - 2, sy - h * .45, tx - 7 + sway * .1, ty + h * .42, tx, ty);
    c.bezierCurveTo(tx + 1, ty + h * .4, xe - 1 - lean * v, ye - v * 1.5, xe - lean * v * .5, ye - v);
  }
  c.lineTo(30, -20); c.lineTo(-30, -20); c.closePath();
}

// tips and valleys, right to left; locks sweep outwards from a high point above the nose
const FRINGE = [39, -8, 35, -22, 33.5, -11.5, 25, -27, 23, -15.5, 13, -32, 11, -21, 1, -36, -7, -23, -9, -33, -20, -16, -22, -28, -32, -12, -34, -23, -39, -8];
function capPath(c, t, lean, lift, sh) {
  const w = (i) => sin(t * 5 + i * 1.9) * 1.3 - lean * 7;
  c.beginPath();
  c.moveTo(-41, 7); c.quadraticCurveTo(-47.5, -2, -48, -15);
  // choppy textured crown
  const T = [-51, -27, -45, -33, -47, -44, -37, -46, -35, -58, -24, -55, -18, -67, -9, -59, 0, -70, 8, -60, 18, -67, 23, -56, 35, -59, 36, -47, 47, -45, 45, -33, 51, -27];
  for (let i = 0; i < T.length; i += 4) {
    const k = clamp((-T[i + 1] - 20) / 45, 0, 1), up = 1 + lift * .12 * k;
    const x = T[i] + w(i) * k, y = T[i + 1] * up;
    c.quadraticCurveTo(x - 3.5, y + 7, x, y);
    if (i + 2 < T.length) c.quadraticCurveTo(x + 4, y + 3, T[i + 2] + w(i) * k * .5, T[i + 3]);
  }
  c.quadraticCurveTo(48.5, -22, 48, -15); c.quadraticCurveTo(47.5, -2, 41, 7);
  c.lineTo(38.5, 1);
  for (let i = 0; i < FRINGE.length; i += 4) {
    const s = sh * (1 - abs(FRINGE[i]) / 52);
    const x = FRINGE[i] + s, y = FRINGE[i + 1];
    const R = FRINGE[i] > 0;
    c.quadraticCurveTo(x + (R ? 1 : 4), y - (R ? 6 : 7), x, y);
    if (i + 2 < FRINGE.length) c.quadraticCurveTo(x - (R ? 4 : 1), y - (R ? 7 : 6), FRINGE[i + 2] + s, FRINGE[i + 3]);
  }
  c.lineTo(-38.5, 1);
  c.closePath();
}

function fireHairBack(Q, o) {
  const c = Q.ctx;
  flame(c, o.t, 7, 45, 36, 0, o.lean, o.lift);
  ink(Q, lin(c, 'f1', 0, -102, 0, -44, [0, '#ffb52e', .35, '#ff7a1c', .75, '#e23a12', 1, '#8c1c10']), Q.rim ? 0 : 0);
  if (Q.rim) return;
  flame(c, o.t * 1.15 + 3, 6, 37, 25, 5, o.lean, o.lift);
  c.fillStyle = lin(c, 'f2', 0, -90, 0, -46, [0, '#fff3a6', .4, '#ffd23f', .8, '#ff8a1f', 1, '#d9430f']); c.fill();
}
function fireHairFront(Q, o) {
  const c = Q.ctx;
  capPath(c, o.t, o.lean, o.lift, o.turn * .7);
  ink(Q, lin(c, 'f3', 0, -70, 0, 6, [0, '#ff8a24', .1, '#c2380f', .24, '#5a1c12', .42, '#231512', 1, '#1a100e']), Q.rim ? 1.2 : 0);
  if (Q.rim) return;
  // light through the texture
  c.beginPath();
  c.moveTo(-33, -31); c.quadraticCurveTo(-31, -43, -21, -50);
  c.moveTo(-14, -38); c.quadraticCurveTo(-13, -48, -4, -57);
  c.moveTo(9, -39); c.quadraticCurveTo(15, -48, 13, -57);
  c.moveTo(27, -34); c.quadraticCurveTo(33, -41, 31, -50);
  line(c, lin(c, 'f4', 0, -58, 0, -30, [0, '#ff9a3c', .5, '#8a3518', 1, '#3d231b']), max(1.8, 1 / Q.px));
  if (Q.fine) {                             // wispy strands over the forehead
    c.beginPath();
    const s = o.turn * .7;
    for (const [x, y, x2, y2] of [[-16, -29, -27, -15], [-6, -32, -14, -18], [-2, -33, -3, -21.5], [5, -33, 16, -17.5], [9, -32, 5.5, -22], [18, -29, 29, -13.5]]) {
      c.moveTo(x + s, y); c.quadraticCurveTo(x + s, (y + y2) / 2, x2 + s, y2);
    }
    line(c, 'rgba(48,26,18,.7)', 1);
  }
}

// ---- her hair: long black curls that turn into water ---------------------------------------------
// The mass is a union of round curl lobes; the ends are breaking-wave hooks.
const LOBES = [], HOOKS = [];
for (const s of [-1, 1]) {
  for (const [x, y, r] of [[41, -36, 11], [47, -21, 11.5], [48, -4, 12.5], [52, 13, 13], [51, 31, 14], [55, 47, 12.5], [39, 46, 14], [43, 60, 11.5], [29, 58, 10.5], [28, 38, 13]])
    LOBES.push({ s, x: x * s, y, r });
  // x, y root; d heading offset; w root width; l length
  for (const [x, y, d, w, l] of [[58, 45, .15, 8, 5.6], [52, 57, .1, 8.5, 6], [41, 63, .05, 8.5, 6.2], [28, 60, .2, 8, 5.4]])
    HOOKS.push({ s, x: x * s, y, d, w, l });
}
const moved = { x: 0, y: 0 };
function drift(o, x, y, s) {               // where the point of hair at x,y is right now
  const k = clamp((y + 34) / 95, 0, 1.15), k2 = k * k;
  moved.x = x - o.lean * 24 * k2 + sin(o.t * 2.3 - y * .06 + s) * 2 * k + (o.lift > 0 ? o.lift * 11 * k2 * s : o.lift * 5 * k2 * s);
  moved.y = y - o.lift * 13 * k2 * (o.lift > 0 ? 1.5 : .7) + cos(o.t * 2.3 - y * .05 + s) * 1.1 * k;
  return moved;
}
const HN = 11, HA = new Array((HN + 1) * 4);
function hook(c, o, H) {
  const m = drift(o, H.x, H.y, H.s);
  let x = m.x, y = m.y - 4;
  let th = Math.PI / 2 + H.s * (H.d + .25) + sin(o.t * 2.6 + H.x) * .1 + o.lean * .35;
  const last = HA.length - 2;
  for (let i = 0; i <= HN; i++) {
    const k = i / HN, w = H.w * (1 - k) ** .8 + .5, nx = -sin(th) * w, ny = cos(th) * w;
    HA[i * 2] = x + nx; HA[i * 2 + 1] = y + ny; HA[last - i * 2] = x - nx; HA[last - i * 2 + 1] = y - ny;
    const st = H.l * (1 - k * .62);
    x += cos(th) * st; y += sin(th) * st;
    th -= H.s * (.12 + k * .62);
  }
  smooth(c, HA); c.closePath();
}
const HAIRSTOPS = [0, '#2a2231', .3, '#17111c', .68, '#17121f', .79, '#1b2f6b', .89, '#1f7fd6', 1, '#4fc6f7'];
const hairFill = (c) => lin(c, 'w1', 0, -62, 0, 84, HAIRSTOPS);

function waterHairBack(Q, o) {
  const c = Q.ctx, W = Q.rim ? 1 : 0, M = [];
  for (const L of LOBES) { const m = drift(o, L.x, L.y, L.s); M.push(m.x, m.y); }
  if (Q.rim) { c.strokeStyle = c.fillStyle = Q.P.rim; } else c.fillStyle = hairFill(c);
  // separate fills, so overlaps with opposite winding never punch holes
  if (W) for (const H of HOOKS) { c.beginPath(); hook(c, o, H); c.lineJoin = 'round'; c.lineWidth = 2 + Q.rimW; c.stroke(); c.fill(); }
  c.beginPath();
  LOBES.forEach((L, i) => { const r = L.r + (W ? 1 + Q.rimW / 2 : 0); c.moveTo(M[i * 2] + r, M[i * 2 + 1]); c.arc(M[i * 2], M[i * 2 + 1], r, 0, TAU); });
  c.fill();
  c.beginPath(); c.moveTo(0, -61.5); c.bezierCurveTo(26, -66, 46, -52, 48, -30); c.lineTo(42, 44); c.lineTo(-42, 44); c.lineTo(-48, -30);
  c.bezierCurveTo(-46, -52, -26, -66, 0, -61.5); c.closePath(); c.fill();
  if (W) { c.lineWidth = 2 + Q.rimW; c.stroke(); return; }
  // curl shading: dark crease under each lobe, light on its shoulder
  const seg = (a0, a1, k, dx) => {
    c.beginPath();
    LOBES.forEach((L, i) => {
      if (i % 10 < 1) return;
      const r = L.r * k, x = M[i * 2] + dx * L.s, y = M[i * 2 + 1], a = L.s > 0 ? a0 : Math.PI - a0, b = L.s > 0 ? a1 : Math.PI - a1;
      c.moveTo(x + cos(a) * r, y + sin(a) * r); c.arc(x, y, r, a, b, L.s < 0);
    });
  };
  seg(-.1, 2.3, .92, 0);
  line(c, lin(c, 'w4', 0, -40, 0, 76, [0, '#08060b', .68, '#0a0814', .86, '#122a63', 1, '#1a6cc0']), max(1.7, .8 / Q.px));
  seg(-2.1, -.35, .62, 1);
  line(c, lin(c, 'w2', 0, -40, 0, 74, [0, '#5b4f69', .6, '#4c4260', .8, '#4a7fd6', .95, '#8fe6ff', 1, '#c9f6ff']), max(2, .9 / Q.px));
  c.lineJoin = 'round'; c.lineWidth = max(1.8, .9 / Q.px);
  for (const H of HOOKS) {
    c.beginPath(); hook(c, o, H);
    c.strokeStyle = lin(c, 'w6', 0, 40, 0, 84, [0, 'rgba(18,42,99,0)', .4, '#143c86', 1, '#1b74c8']); c.stroke();
    c.fillStyle = hairFill(c); c.fill();
  }
  c.beginPath();
  for (const H of HOOKS) { const m = drift(o, H.x, H.y, H.s); c.moveTo(m.x - H.s * 2, m.y); c.quadraticCurveTo(m.x - H.s * 2, m.y + 11, m.x + H.s * 7, m.y + 13.5); }
  line(c, lin(c, 'w5', 0, 44, 0, 80, [0, '#3563b8', .5, '#8fe4ff', 1, '#eaffff']), max(1.7, .8 / Q.px));
}

function waterHairFront(Q, o) {
  const c = Q.ctx, h = o.turn * .55, f = -o.lean * 7, u = -o.lift * 4;
  const w = (i) => sin(o.t * 2.2 + i) * .8;
  // two wavy curtains falling from the middle part, each ending in a ringlet by the jaw
  c.beginPath();
  for (const s of [-1, 1]) {
    c.moveTo(h, -61.5);
    c.bezierCurveTo(s * 20, -66, s * 41, -57, s * 46, -40);
    c.quadraticCurveTo(s * 56, -31, s * 50, -17);
    c.quadraticCurveTo(s * 59 + w(1), -6, s * 50, 7);
    c.quadraticCurveTo(s * 58 + w(2) + f * .5, 18, s * 49 + f * .6, 29 + u * .5);
    c.quadraticCurveTo(s * 53 + f, 41 + u, s * 42 + f, 47 + u);
    c.quadraticCurveTo(s * 34 + f, 50 + u, s * 32 + f, 43 + u);
    c.quadraticCurveTo(s * 40 + f * .7, 39 + u, s * 35 + f * .4, 29);
    c.quadraticCurveTo(s * 28.5, 21, s * 36, 10);
    c.quadraticCurveTo(s * 40, 3, s * 34.5 + h * .2, -6);
    c.quadraticCurveTo(s * 31 + h * .4, -13, s * 31.5 + h * .5, -19);
    c.bezierCurveTo(s * 29 + h * .7, -31, s * 13 + h, -35.5, h, -43);
    c.closePath();
  }
  ink(Q, hairFill(c), Q.rim ? 1 : 0);
  if (Q.rim) return;
  c.beginPath();
  for (const s of [-1, 1]) {
    c.moveTo(s * 6 + h, -56); c.bezierCurveTo(s * 23 + h, -54, s * 38, -43, s * 40, -27);
    c.quadraticCurveTo(s * 48, -17, s * 41, -5); c.quadraticCurveTo(s * 38, 4, s * 44, 11);
    c.quadraticCurveTo(s * 47, 20, s * 41 + f * .4, 28); c.quadraticCurveTo(s * 40 + f * .6, 34, s * 43 + f, 40 + u);
  }
  line(c, lin(c, 'w3', 0, -56, 0, 40, [0, '#6a5c7a', .45, '#4a3f5a', 1, '#443a62']), max(2, .9 / Q.px));
  if (Q.fine) {
    c.beginPath();
    for (const s of [-1, 1]) {
      c.moveTo(s * 11 + h, -59); c.bezierCurveTo(s * 32, -57, s * 44, -44, s * 46, -31);
      c.moveTo(s * 7 + h, -50.5); c.bezierCurveTo(s * 20 + h, -46, s * 34, -37, s * 36, -22);
      c.quadraticCurveTo(s * 38, -15, s * 43, -11);
      c.moveTo(s * 48, -13); c.quadraticCurveTo(s * 53, -5, s * 47, 4);
      c.moveTo(s * 40, 12); c.quadraticCurveTo(s * 34, 20, s * 38 + f * .3, 27);
      c.moveTo(s * 49, 13); c.quadraticCurveTo(s * 52, 20, s * 46 + f * .4, 28);
    }
    line(c, 'rgba(132,116,152,.6)', 1.1);
    c.beginPath(); c.moveTo(h, -61); c.lineTo(h, -44); line(c, '#8a6a62', 1.2);
  }
}

// Long curls lying in front of the shoulders (portrait only; the sprite's body is too small for them).
const RINGLETS = [[41, 30, 10], [46, 43, 10.5], [38, 54, 10.5], [45, 67, 10], [38, 78, 8.5], [51, 57, 9.5], [54, 74, 9]];
function ringlets(Q, o) {
  if (Q.rim) return;
  const c = Q.ctx, P = [];
  for (const s of [-1, 1]) for (const [x, y, r] of RINGLETS) { const m = drift(o, x * s, y, s); P.push([m.x, m.y, r, s]); }
  const all = (grow) => { c.beginPath(); for (const [x, y, r] of P) { c.moveTo(x + r + grow, y); c.arc(x, y, r + grow, 0, TAU); } c.fill(); };
  c.fillStyle = '#0d0a14'; all(1.4);
  c.fillStyle = lin(c, 'r1', 0, 20, 0, 88, [0, '#17111c', .5, '#17121f', .7, '#1b2f6b', .88, '#1f7fd6', 1, '#4fc6f7']); all(0);
  const arcs = (k, a0, a1) => {
    c.beginPath();
    for (const [x, y, r, s] of P) { const a = s > 0 ? a0 : Math.PI - a0, b = s > 0 ? a1 : Math.PI - a1; c.moveTo(x + cos(a) * r * k, y + sin(a) * r * k); c.arc(x, y, r * k, a, b, s < 0); }
  };
  arcs(.9, .1, 2.4); line(c, lin(c, 'r2', 0, 20, 0, 88, [0, '#08060b', .55, '#0a0814', .8, '#122a63', 1, '#1a6cc0']), max(1.5, .8 / Q.px));
  arcs(.58, -2.2, -.3); line(c, lin(c, 'r3', 0, 20, 0, 84, [0, '#5b4f69', .5, '#4c4260', .7, '#4a7fd6', 1, '#a5eeff']), max(1.8, .8 / Q.px));
}

// ---- whole head ---------------------------------------------------------------------------------
function headBack(Q, who, o) { (who === 'fire' ? fireHairBack : waterHairBack)(Q, o); }
function headFront(Q, who, o) {
  const { ctx: c, P } = Q, fire = who === 'fire';
  const lw = max(1.6, 1 / Q.px);
  if (fire) {
    for (const s of [-1, 1]) {
      const x = s * 43 - o.turn * .35;
      oval(c, x, 5, 6.6, 9.6, s * .12); ink(Q, P.skin, lw);
      if (!Q.rim) { c.beginPath(); c.arc(x + s * .6, 5, 3.6, s > 0 ? -1.6 : 1.5, s > 0 ? 1.4 : 4.7); line(c, P.soft, 1.5); }
    }
  }
  facePath(c, who);
  ink(Q, P.skin, lw);
  if (!Q.rim) {
    c.save(); facePath(c, who); c.clip();
    // soft shade under the hair and along the back of the jaw
    c.fillStyle = P.skinLo; c.globalAlpha *= .5;
    c.beginPath(); c.moveTo(-50, -60); c.lineTo(-50, 50); c.lineTo(8, 50);
    c.bezierCurveTo(-26, 42, -36, 20, -36.5, -4);
    if (fire) { c.quadraticCurveTo(-30, -24, 0, -26); c.quadraticCurveTo(30, -24, 44, -4); }
    else { c.quadraticCurveTo(-26, -29, o.turn * .55, -37); c.quadraticCurveTo(28, -29, 36, -8); }
    c.lineTo(50, -60); c.closePath(); c.fill();
    c.restore();
    features(Q, who, o);
  }
  (fire ? fireHairFront : waterHairFront)(Q, o);
}

// ---- body (world units, feet at 0,0, facing right) ----------------------------------------------
function limb(Q, x0, y0, x1, y1, x2, y2, w, col) {
  const c = Q.ctx;
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2);
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (Q.rim) { c.strokeStyle = Q.P.rim; c.lineWidth = w + 1.4 + Q.rimW; c.stroke(); return; }
  c.strokeStyle = Q.P.line; c.lineWidth = w + 1.4; c.stroke();
  c.strokeStyle = col; c.lineWidth = w; c.stroke();
}
function shoe(Q, who, x, y, rot) {
  const c = Q.ctx, fire = who === 'fire';
  c.save(); c.translate(x, y); c.rotate(rot);
  c.beginPath(); c.moveTo(-2.7, -3.4); c.quadraticCurveTo(-3.2, 0, -2.6, 0); c.lineTo(4.4, 0);
  c.quadraticCurveTo(5.2, -2.6, 1.8, -3); c.lineTo(1.2, -3.8); c.closePath();
  ink(Q, fire ? '#d8401f' : '#f4fbff', .7);
  if (!Q.rim) {
    c.beginPath(); c.moveTo(-2.4, -.35); c.lineTo(4.3, -.35); line(c, fire ? '#ffc23d' : '#45c4f5', 1.1);
  }
  c.restore();
}
function hand(Q, x, y) { oval(Q.ctx, x, y, 2.1, 2.1); ink(Q, Q.P.skin, .7); }

function arm(Q, who, sx, sy, hx, hy, bend) {
  const mx = (sx + hx) / 2 + bend, my = (sy + hy) / 2 + 1.2;
  if (who === 'fire') {
    hand(Q, hx, hy);
    const wx = lerp(mx, hx, .55), wy = lerp(my, hy, .55);
    limb(Q, sx, sy, mx, my, wx, wy, 4.4, '#e8dabd');
    if (!Q.rim) {                          // glowing cuff
      const d = Math.hypot(hx - mx, hy - my) || 1, ux = (hx - mx) / d, uy = (hy - my) / d;
      Q.ctx.beginPath(); Q.ctx.moveTo(wx + ux * 1.3 - uy * 1.7, wy + uy * 1.3 + ux * 1.7); Q.ctx.lineTo(wx + ux * 1.3 + uy * 1.7, wy + uy * 1.3 - ux * 1.7);
      line(Q.ctx, '#ff8a2b', 1.3);
    }
  } else {
    limb(Q, sx, sy, mx, my, hx, hy, 3.1, Q.P.skin);
    hand(Q, hx, hy);
    oval(Q.ctx, sx + (hx - sx) * .1, sy + (hy - sy) * .1, 2.6, 2.5); ink(Q, '#5fb4f0', .7);
  }
}

function torso(Q, who, o) {
  const c = Q.ctx;
  if (who === 'fire') {
    c.beginPath(); c.moveTo(-4.5, -24.5); c.quadraticCurveTo(-8.2, -24, -8.4, -19); c.lineTo(-7.8, -9.5);
    c.quadraticCurveTo(0, -7.6, 7.8, -9.5); c.lineTo(8.4, -19); c.quadraticCurveTo(8.2, -24, 4.5, -24.5); c.closePath();
    ink(Q, lin(c, 'sw', 0, -24, 0, -8, [0, '#efe3c8', .7, '#e0d0b0', 1, '#cbb68f']), .8);
    if (Q.rim) return;
    c.beginPath(); c.moveTo(-7.8, -11.2); c.quadraticCurveTo(0, -9.3, 7.8, -11.2); line(c, '#b59f78', .7);
    oval(c, 1, -23, 5.6, 3.5); c.fillStyle = '#c7b48f'; c.fill();       // crew collar
    oval(c, 1, -23.4, 4.6, 2.9); c.fillStyle = '#1b1819'; c.fill();     // black tee
  } else {
    const sw = o.sway;
    c.beginPath(); c.moveTo(-4.6, -24); c.quadraticCurveTo(-6.6, -23, -6, -19.5); c.lineTo(-5, -15.4);
    c.quadraticCurveTo(-8, -11.5, -9.8 + sw, -7.4);
    for (let i = 0; i < 4; i++) {
      const x0 = -9.8 + i * 4.9 + sw, x1 = x0 + 4.9;
      c.quadraticCurveTo((x0 + x1) / 2, -4.6 + (i % 2 ? .6 : 0) + sin(o.t * 4 + i) * .4, x1, -7.2);
    }
    c.quadraticCurveTo(8, -11.5, 5, -15.4); c.lineTo(6, -19.5); c.quadraticCurveTo(6.6, -23, 4.6, -24); c.closePath();
    ink(Q, lin(c, 'dr', 0, -24, 0, -5, [0, '#64baf5', .5, '#3f93e6', 1, '#2f6fd0']), .8);
    if (Q.rim) return;
    c.beginPath(); c.moveTo(-5.2, -15.3); c.quadraticCurveTo(0, -14, 5.2, -15.3); line(c, '#d6f3ff', 1.1);
    c.beginPath(); c.moveTo(-8.8 + sw, -8.6);
    for (let i = 0; i < 4; i++) { const x = -8.8 + i * 4.4 + sw; c.quadraticCurveTo(x + 2.2, -6.4, x + 4.4, -8.6); }
    line(c, '#a9e6ff', .9);
    c.beginPath(); c.moveTo(-3.6, -24.4); c.quadraticCurveTo(-3, -19, 1, -18.6); c.quadraticCurveTo(5, -19, 5.4, -24.4); c.closePath();
    c.fillStyle = Q.P.skin; c.fill();
  }
}
function pendant(Q, x, y, r, chainW, t) {   // chain from the neck sides, silver teardrop
  const c = Q.ctx;
  drop(c, x, y, r); c.fillStyle = '#eef4fb'; c.fill(); line(c, '#8fa3bb', r * .28);
  dot(c, x, y + r * .1, r * .42, '#b9d3ea');
  if (Q.fine && r > 3) {
    c.beginPath(); c.arc(x, y - r * .15, r * .62, .35, Math.PI - .35); c.moveTo(x + r * .45, y - r * .35); c.arc(x, y - r * .5, r * .5, .3, Math.PI - .3);
    line(c, '#7f94ad', r * .13);
  }
  const g = max(0, sin(t * 1.7)) ** 12;
  if (g > .05) {
    c.beginPath(); const q = r * 2.2 * g; c.moveTo(x - q, y - r); c.lineTo(x + q, y - r); c.moveTo(x, y - r - q); c.lineTo(x, y - r + q);
    line(c, '#fff', chainW);
  }
}

// ---- loose particles ----------------------------------------------------------------------------
function embers(c, t, n, k) {
  for (let i = 0; i < n; i++) {
    const p = fract(t * (.55 + rnd(i) * .3) + rnd(i + 9)), a = sin(p * Math.PI);
    dot(c, (rnd(i + 3) - .5) * 24 - k * p * 16 + sin(t * 4 + i * 2) * 1.6, -61 - p * 17, 1.05 * a, i % 2 ? '#ffd25a' : '#ff8a2b');
  }
}
function droplets(c, t, n, k) {
  for (let i = 0; i < n; i++) {
    const p = fract(t * (.5 + rnd(i + 20) * .25) + rnd(i + 31)), s = i % 2 ? 1 : -1;
    const x = s * (17 + rnd(i + 5) * 6 + p * 3) - k * p * 12, y = -20 + p * p * 19;
    drop(c, x, y, 1.35 * min(1, (1 - p) * 3) * min(1, p * 6)); c.fillStyle = i % 3 ? '#7fdcff' : '#d8f8ff'; c.fill();
  }
}

// ---- scratch layer, so fades treat the figure as one picture --------------------------------------
const HEADROOM = 108;
let layer = null;
function faded(ctx, alpha, px, draw) {
  const R = 52, w = Math.ceil(R * 2 * px), h = Math.ceil(HEADROOM * px + 10 * px);
  if (!layer) layer = document.createElement('canvas');
  if (layer.width < w || layer.height < h) { layer.width = max(w, layer.width); layer.height = max(h, layer.height); }
  const g = layer.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w + 2, h + 2);
  g.setTransform(px, 0, 0, px, R * px, HEADROOM * px);
  draw(g);
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.drawImage(layer, 0, 0, w, h, -R, -HEADROOM, w / px, h / px);
  ctx.restore();
}

function blinkAt(t, seed) {
  const p = fract(t / 3.7 + seed);
  return p < .035 ? abs(p / .0175 - 1) : (p > .5 && p < .535 && fract(t / 7.4 + seed) > .5) ? abs((p - .5) / .0175 - 1) : 1;
}

// ---- figure -------------------------------------------------------------------------------------
function figure(ctx, who, a, px) {
  const { t, vx, vy, ground, pose, door } = a;
  const fire = who === 'fire', P = PAL[who];
  const v = abs(vx), speed = clamp(v / 3.6, 0, 1);
  const win = pose === 'win', push = pose === 'push' && ground;
  const air = !ground && !win;
  const run = ground && !win && (speed > .1 || push || door > 0 && door < 1);
  const amp = push ? .55 : run ? max(.45, speed) : 0;
  const ph = t * (push ? 11 : 21);
  const off = fire ? 0 : 1.3;

  // hip/shoulder rig: index 0 = far side, 1 = near side
  const feet = [[-3.4, 0, 0], [3.4, 0, 0]], hands = [[-9.6, -13.2], [9.6, -13.2]];
  let bob = 0, tilt = 0, sx = 1, sy = 1, head = 0;
  let mood = 'soft';
  if (run) {
    for (let i = 0; i < 2; i++) {
      const q = ph + i * Math.PI;
      feet[i] = [sin(q) * 7 * amp + (i ? .8 : -.8), -max(0, cos(q)) * 4.6 * amp, -sin(q) * .5 * amp + (cos(q) > 0 ? .45 * amp : 0)];
      hands[i] = push ? [13.5 + i, -17.5 + i * 2.6 + sin(ph) * .4] : [(i ? 7 : -7) - sin(q) * 6.5 * amp, -14.6 - abs(sin(q)) * 1.8 * amp];
    }
    bob = -abs(sin(ph)) * 1.7 * amp; tilt = push ? .16 : .09 * speed;
    head = sin(ph * 2) * .02 * amp;
    if (push) mood = 'push';
  } else if (air) {
    const up = vy < 0;
    const k = clamp(abs(vy) / 9, 0, 1);
    sy = 1 + .11 * k; sx = 1 - .07 * k;
    if (up) { feet[0] = [-4.6, 1, .55]; feet[1] = [3.6, -3.4, .1]; hands[0] = [-10, -22 - 4 * k]; hands[1] = [10.5, -23 - 4 * k]; }
    else { feet[0] = [-4.4, -1.4, .3]; feet[1] = [4.6, .4, -.15]; hands[0] = [-12.5, -20 - 5 * k]; hands[1] = [12.5, -20 - 5 * k]; if (k > .35) mood = 'wide'; }
    tilt = clamp(vx * a.face, -3.6, 3.6) * .016;
  } else if (win) {
    const j = abs(sin(t * 5.2 + off));
    bob = -j * 6; sy = 1 + .05 * j - .07 * (1 - j) ** 3; sx = 2 - sy;
    for (let i = 0; i < 2; i++) feet[i] = [(i ? 1 : -1) * (3.4 + j), bob + (j > .3 ? j * 1.2 : 0), (i ? -1 : 1) * j * .25];
    const wv = sin(t * 10.4 + off) * 1.6;
    hands[0] = [-17.5 + wv, -35 + bob]; hands[1] = [17.5 + wv, -35 + bob];
    mood = 'happy'; head = sin(t * 5.2 + off) * .06;
  } else {
    const b = sin(t * 2.6 + off);
    sy = 1 + .013 * b; sx = 1 - .008 * b; head = sin(t * 1.3 + off) * .018;
    hands[0][1] += b * .5; hands[1][1] += b * .5;
  }

  const lvx = clamp(vx * a.face, -4, 4) / 4;
  const o = {
    t: t + off, turn: win ? 0 : 6.5, open: blinkAt(t, fire ? .1 : .62), mood, eye: 1.17,
    lean: lvx * .75, lift: win ? -.15 + sin(t * 10.4 + off) * .25 : air ? clamp(vy / 9, -1, 1) : run ? sin(ph * 2) * .12 * amp : 0,
    sway: run ? -1.1 * amp + sin(ph) * .5 : air ? -lvx * .8 : sin(t * 1.8) * .25,
  };
  const lean01 = o.lean;

  // halo
  ctx.save(); ctx.translate(0, -34 + bob); ctx.scale(1, 1.18);
  const breathe = 1 + .05 * sin(t * 3 + off);
  ctx.scale(breathe, breathe);
  ctx.fillStyle = rad(ctx, 'glow' + who, 37, P.glow); ctx.fillRect(-37, -37, 74, 74); ctx.restore();

  ctx.save(); ctx.scale(sx, sy);
  const Q = { ctx, P, rim: true, rimW: 1.5, px, fine: px * HS > .85 };
  const HQ = { ctx, P, rim: true, rimW: 1.5 / HS, px: px * HS, fine: px * HS > .85 };
  const setHead = (fn) => {
    ctx.save(); ctx.translate(tilt * 8, HEAD_Y + bob); ctx.rotate(head + tilt * .7); ctx.scale(HS, HS); fn(); ctx.restore();
  };
  const upper = (fn) => { ctx.save(); ctx.translate(0, bob); ctx.translate(0, -9); ctx.rotate(tilt); ctx.translate(0, 9); fn(); ctx.restore(); };
  const legCol = fire ? '#6a4038' : P.skin, legW = fire ? 5 : 3.4;
  const drawArms = (i) => upper(() => arm(Q, who, i ? 6.6 : -6.6, -20.2, hands[i][0], hands[i][1] - bob * (win ? 1 : 0), i ? 1.2 : -1.2));

  for (const rim of [true, false]) {
    Q.rim = HQ.rim = rim;
    setHead(() => headBack(HQ, who, o));
    if (!win) drawArms(0);
    for (let i = 0; i < 2; i++) {
      const [fx, fy, fr] = feet[i], hx = i ? 3 : -3;
      limb(Q, hx, -9.5 + bob, (hx + fx) / 2 + (run || air ? 1.6 : 0), (-9.5 + bob + fy) / 2 - 1, fx - .2, fy - 3.4, legW, legCol);
      shoe(Q, who, fx, fy, fr);
    }
    upper(() => torso(Q, who, o));
    if (!win) drawArms(1);
    if (!rim && !fire) upper(() => {
      const c = ctx; c.beginPath(); c.moveTo(-2.4, -23.6); c.quadraticCurveTo(-.5, -20.4, 1, -19.8); c.quadraticCurveTo(2.8, -20.4, 4.4, -23.6);
      line(c, '#c9d6e4', max(.45, .6 / px)); pendant(Q, 1, -17.7, 1.35, .5, t);
    });
    setHead(() => headFront(HQ, who, o));
    if (win) { drawArms(0); drawArms(1); }
  }
  ctx.restore();

  if (fire) embers(ctx, t, 5, lean01); else droplets(ctx, t, 5, lean01);
  if (win) {
    const p = fract(t * .7 + off * .4), s = (p < .15 ? p / .15 : 1) * (1 + .12 * sin(t * 9));
    ctx.save(); ctx.globalAlpha *= p > .75 ? (1 - p) * 4 : 1;
    heart(ctx, sin(t * 3 + off) * 2.5, (fire ? -88 : -76) - p * 9 + bob * .4, 5.4 * s, '#7a1330');
    heart(ctx, sin(t * 3 + off) * 2.5, (fire ? -88 : -76) - p * 9 + bob * .4, 4.4 * s, '#ff5c86', '#ffd0dc');
    ctx.restore();
  }
}

// ---- poof ---------------------------------------------------------------------------------------
function poof(ctx, who, t, st) {
  const fire = who === 'fire';
  const cols = fire ? ['#4a4248', '#6d626a', '#958a92'] : ['#7fb6d8', '#b4dcf0', '#ecf9ff'];
  const once = st !== undefined, k = once ? clamp(st / .9, 0, 1) : .4;
  const grow = once ? .3 + .7 * (1 - (1 - k) ** 3) : .8, fade = once ? 1 - max(0, (k - .45) / .55) : 1;
  ctx.save(); ctx.globalAlpha *= fade;
  for (let lay = 0; lay < 3; lay++) {
    ctx.fillStyle = cols[lay]; ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const an = i / 9 * TAU + rnd(i) * .5, r = (13 + rnd(i + 4) * 7) * grow;
      const wob = once ? 0 : sin(t * 3 + i * 1.8) * 1.6;
      const x = cos(an) * r * 1.05, y = -26 + sin(an) * r - k * 12 * (once ? 1 : 0) + wob;
      const R = (8.5 + rnd(i + 8) * 4.5 - lay * 2.5) * (.45 + .55 * grow) * (once ? 1 - k * .25 : 1);
      ctx.moveTo(x - lay * 1.3 + R, y - lay * 1.6); ctx.arc(x - lay * 1.3, y - lay * 1.6, max(.1, R), 0, TAU);
    }
    const cr = (15 - lay * 2) * (.4 + .6 * grow); ctx.moveTo(cr, -26 - (once ? k * 12 : 0)); ctx.arc(0, -26 - (once ? k * 12 : 0), cr, 0, TAU);
    ctx.fill();
  }
  // a little "whoops" face in the cloud
  if (once) ctx.globalAlpha *= clamp((k - .1) * 8, 0, 1);
  const fy = -27 - (once ? k * 12 : 0), ink2 = fire ? '#2a2228' : '#33648a';
  ctx.beginPath();
  for (const s of [-1, 1]) { const x = s * 5.4; ctx.moveTo(x - 2.2, fy - 2.2); ctx.lineTo(x + 2.2, fy + 2.2); ctx.moveTo(x + 2.2, fy - 2.2); ctx.lineTo(x - 2.2, fy + 2.2); }
  ctx.moveTo(-2.6, fy + 6.6); ctx.quadraticCurveTo(0, fy + 4, 2.6, fy + 6.6);
  line(ctx, ink2, 1.6);
  // wisps, sparks or drops
  for (let i = 0; i < 7; i++) {
    const p = once ? k : fract(t * .7 + rnd(i + 2)), an = -Math.PI * (.08 + .84 * (i + .5) / 7), r = 14 + p * (18 + rnd(i) * 14);
    const x = cos(an) * r, y = -26 + sin(an) * r + p * p * 12, q = (1 - p) * 2.2 + .2;
    if (fire) dot(ctx, x, y, q, i % 2 ? '#ffb13d' : '#ff6a24'); else { drop(ctx, x, y, q); ctx.fillStyle = i % 2 ? '#7fdcff' : '#38a4ec'; ctx.fill(); }
  }
  ctx.restore();
}

function pixelScale(ctx) {
  const m = ctx.getTransform ? ctx.getTransform() : null;
  return m ? Math.hypot(m.a, m.b) || 1 : 1;
}

export function drawCharacter(ctx, who, opts) {
  const a = { x: 0, y: 0, vx: 0, vy: 0, face: 1, ground: true, t: 0, scale: 1, pose: 'auto', door: 0, ...opts };
  a.face = a.face < 0 ? -1 : 1;
  // the sim only reports a win once both are fully inside their doors, so 'win' brings them back out
  if (a.pose === 'win') a.door = a.st === undefined ? 0 : a.door * (1 - clamp(a.st / .3, 0, 1));
  if (a.door >= 1) return;
  const s = a.scale * (1 - .34 * a.door), px = pixelScale(ctx) * s;
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.scale(s, s);
  if (a.pose === 'dead') {
    if (a.st !== undefined && a.st < .14) {     // last flash of the figure before the cloud covers it
      const k = a.st / .14;
      ctx.save(); ctx.scale(a.face * (1 + k * .15), 1 - k * .3);
      faded(ctx, 1 - k, px, (g) => figure(g, who, { ...a, pose: 'auto', vx: 0, vy: 9, ground: false }, px)); ctx.restore();
    }
    poof(ctx, who, a.t, a.st);
  } else {
    ctx.scale(a.face, 1);
    if (a.door > .001) faded(ctx, 1 - a.door ** 1.5, px, (g) => figure(g, who, a, px));
    else figure(ctx, who, a, px);
  }
  ctx.restore();
}

// ---- portraits ------------------------------------------------------------------------------------
// Bust inside a size x size box centred on cx, cy. No background. The lower edge is a half circle,
// so it sits cleanly on a round frame.
export function drawPortrait(ctx, who, cx, cy, size, t = 0) {
  const fire = who === 'fire', P = PAL[who], k = size / 176;
  const px = pixelScale(ctx) * k, fine = px > .5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath(); ctx.moveTo(-size * .5, 0); ctx.lineTo(-size * .5, -size * .62); ctx.lineTo(size * .5, -size * .62); ctx.lineTo(size * .5, 0);
  ctx.arc(0, 0, size * .5, 0, Math.PI); ctx.closePath(); ctx.clip();
  ctx.scale(k, k);
  ctx.fillStyle = rad(ctx, 'pglow' + who, 88, P.glow); ctx.fillRect(-88, -88, 176, 176);
  ctx.translate(0, fire ? 12 : 1);
  const b = sin(t * 2.2 + (fire ? 0 : 1.3));
  const o = { t: t + (fire ? 0 : 1.3), turn: 0, open: blinkAt(t, fire ? .1 : .62), mood: 'soft', eye: size < 60 ? 1.15 : 1.02, lean: sin(t * .9) * .06, lift: b * .03, sway: 0 };
  const Q = { ctx, P, rim: true, rimW: 2.2, px, fine };
  const c = ctx;
  const inHead = (fn) => { c.save(); c.translate(0, b * .8); c.rotate(sin(t * 1.1 + (fire ? 0 : 2)) * .02); fn(); c.restore(); };
  for (const rim of [true, false]) {
    Q.rim = rim;
    inHead(() => headBack(Q, who, o));
    // shoulders
    c.save(); c.translate(0, b * .5);
    c.beginPath();
    if (fire) { c.moveTo(-22, 47); c.bezierCurveTo(-46, 53, -64, 58, -70, 96); c.lineTo(70, 96); c.bezierCurveTo(64, 58, 46, 53, 22, 47); }
    else { c.moveTo(-14, 50); c.bezierCurveTo(-34, 57, -50, 60, -55, 96); c.lineTo(55, 96); c.bezierCurveTo(50, 60, 34, 57, 14, 50); }
    c.closePath();
    ink(Q, fire ? lin(c, 'psw', 0, 46, 0, 92, [0, '#efe3c8', 1, '#d3c09a']) : P.skin, 1.6);
    if (!rim) {
      if (fire) {
        c.beginPath(); c.ellipse(0, 46, 31, 19, 0, 0, Math.PI); c.closePath(); c.fillStyle = '#dccba8'; c.fill(); line(c, '#b59f78', 1.4);
        c.beginPath(); c.ellipse(0, 44, 25, 15, 0, 0, Math.PI); c.closePath(); c.fillStyle = '#1b1819'; c.fill();
        c.beginPath(); c.moveTo(-17, 30); c.lineTo(-18, 45); c.quadraticCurveTo(0, 56, 18, 45); c.lineTo(17, 30); c.closePath(); c.fillStyle = P.skinLo; c.fill();
        c.beginPath(); c.moveTo(-50, 72); c.quadraticCurveTo(-47, 66, -40, 64); c.moveTo(50, 72); c.quadraticCurveTo(47, 66, 40, 64); line(c, '#b59f78', 1.4);
      } else {
        c.beginPath(); c.moveTo(-13, 30); c.lineTo(-13.5, 52); c.quadraticCurveTo(0, 60, 13.5, 52); c.lineTo(13, 30); c.closePath(); c.fillStyle = P.skinLo; c.fill();
        c.beginPath(); c.moveTo(-50, 70); c.quadraticCurveTo(-33, 60, -26, 60); c.quadraticCurveTo(-20, 80, 0, 82); c.quadraticCurveTo(20, 80, 26, 60);
        c.quadraticCurveTo(33, 60, 50, 70); c.lineTo(58, 98); c.lineTo(-58, 98); c.closePath();
        c.fillStyle = lin(c, 'pdr', 0, 58, 0, 92, [0, '#64baf5', 1, '#2f7bdb']); c.fill();
        c.beginPath(); c.moveTo(-26, 60); c.quadraticCurveTo(-20, 80, 0, 82); c.quadraticCurveTo(20, 80, 26, 60); line(c, '#d6f3ff', 2.2);
        c.beginPath(); c.moveTo(-13, 50); c.quadraticCurveTo(-7, 62, 0, 65); c.quadraticCurveTo(7, 62, 13, 50); line(c, '#aebccb', max(1, .7 / px));
        pendant(Q, 0, 72, 4, 1, t);
      }
    }
    c.restore();
    if (!fire) inHead(() => ringlets(Q, o));
    inHead(() => headFront(Q, who, o));
  }
  ctx.restore();
}
