// Soft darkness for `level.dark`: one tiny mask, stretched over the world. Also reveals `glow` entities inside a player's light.
import { WORLD_W as W, WORLD_H as H, PW, PH } from '../const.js';
import { clamp, makeCanvas, mix, rgba, glow } from './util.js';

export const LIGHT_R = 205; // full light to about 4 tiles, gone at 6.4
const K = 8, NIGHT = 0.85; // mask texels are 8 units wide; 15% of the scene always shines through
let spot;
function spotSprite() { // white disc with a soft rim
  if (spot) return spot;
  spot = makeCanvas(256, 256); const c = spot.getContext('2d'), g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [q, a] of [[0, 1], [0.6, 1], [0.7, 0.86], [0.8, 0.5], [0.9, 0.16], [1, 0]]) g.addColorStop(q, `rgba(255,255,255,${a})`);
  c.fillStyle = g; c.fillRect(0, 0, 256, 256); return spot;
}
export function createDark() {
  const mask = makeCanvas(W / K, H / K), m = mask.getContext('2d'), scratch = makeCanvas(8, 8), sc = scratch.getContext('2d');
  const eye = [{ x: 0, y: 0, r: 0 }, { x: 0, y: 0, r: 0 }];
  return {
    eye,
    update(s, pos, t) { for (let i = 0; i < 2; i++) { const e = eye[i], p = s.p[i]; e.x = pos[i].x + PW / 2; e.y = pos[i].y + PH * 0.42; e.r = LIGHT_R * (1 + 0.012 * Math.sin(t * 8.3 + i * 2) + 0.01 * Math.sin(t * 13.1 + i)) * (p.dead ? clamp(1 - s.st / 45, 0.25, 1) : 1); } },
    // lights: [x, y, rx, ry, strength]
    draw(ctx, th, lights, lift, night = NIGHT) {
      m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1; m.clearRect(0, 0, mask.width, mask.height); m.fillStyle = rgba(mix(th.bar, '#101a34', 0.35), night * (1 - lift)); m.fillRect(0, 0, mask.width, mask.height);
      m.setTransform(1 / K, 0, 0, 1 / K, 0, 0); m.globalCompositeOperation = 'destination-out'; const sp = spotSprite();
      for (const l of lights) { m.globalAlpha = l[4]; m.drawImage(sp, l[0] - l[2], l[1] - l[3], l[2] * 2, l[3] * 2); }
      for (const e of eye) { m.globalAlpha = 1; m.drawImage(sp, e.x - e.r, e.y - e.r, e.r * 2, e.r * 2); }
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; ctx.drawImage(mask, 0, 0, W, H); ctx.restore();
      glow(ctx, eye[0].x, eye[0].y, eye[0].r * 1.05, '#ff9a45', 0.34 * (1 - lift)); glow(ctx, eye[1].x, eye[1].y, eye[1].r * 1.05, '#4aa8ff', 0.36 * (1 - lift));
    },
    // Draws fn(ctx) for the part of rect lit by the players in `who`, faded along the rim of the light.
    reveal(ctx, S, rect, who, fn) {
      let [x0, y0, x1, y1] = [rect.x, rect.y, rect.x + rect.w, rect.y + rect.h];
      for (const i of who) { const e = eye[i]; x0 = Math.max(x0, e.x - e.r); y0 = Math.max(y0, e.y - e.r); x1 = Math.min(x1, e.x + e.r); y1 = Math.min(y1, e.y + e.r); }
      if (x1 - x0 < 1 || y1 - y0 < 1) return;
      const w = Math.ceil((x1 - x0) * S), h = Math.ceil((y1 - y0) * S);
      if (scratch.width < w || scratch.height < h) { scratch.width = Math.max(scratch.width, w); scratch.height = Math.max(scratch.height, h); } else { sc.setTransform(1, 0, 0, 1, 0, 0); sc.globalCompositeOperation = 'source-over'; sc.clearRect(0, 0, w, h); }
      sc.save();
      try {
        sc.beginPath(); sc.rect(0, 0, w, h); sc.clip(); sc.setTransform(S, 0, 0, S, -x0 * S, -y0 * S); sc.globalAlpha = 1; fn(sc);
        sc.globalAlpha = 1; sc.globalCompositeOperation = 'destination-in'; for (const i of who) { const e = eye[i]; sc.drawImage(spotSprite(), e.x - e.r, e.y - e.r, e.r * 2, e.r * 2); }
      } catch (err) { scratch.width = scratch.width; throw err; } // resets every half-finished save and clip
      sc.restore(); ctx.drawImage(scratch, 0, 0, w, h, x0, y0, w / S, h / S);
    },
  };
}
