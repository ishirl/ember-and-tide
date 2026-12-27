// Fixed-size particle pool. Nothing is allocated while playing.
import { TAU, glowSprite, heartPath, dropPath, starPath } from './util.js';
const MAX = 420;
export function createParticles() {
  const pool = Array.from({ length: MAX }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, life: 0, max: 1, size: 1, kind: 'dot', color: '#fff', rot: 0, vr: 0, a: 1 }));
  let next = 0, limit = MAX;
  return {
    pool,
    setLimit(n) { limit = Math.min(MAX, n); for (let i = limit; i < MAX; i++) pool[i].on = false; next = 0; },
    clear() { for (const p of pool) p.on = false; },
    // kinds: dot | glow | smoke | chip | heart | drop | star
    add(kind, x, y, vx, vy, life, size, color, g = 0, a = 1, drag = 0) {
      const p = pool[next]; next = (next + 1) % limit;
      p.on = true; p.kind = kind; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = p.max = life; p.size = size; p.color = color; p.g = g; p.a = a; p.drag = drag;
      p.rot = kind === 'chip' ? Math.random() * 6 : 0; p.vr = (Math.random() - 0.5) * 9;
    },
    update(dt) {
      for (let i = 0; i < limit; i++) {
        const p = pool[i]; if (!p.on) continue;
        if ((p.life -= dt) <= 0) { p.on = false; continue; }
        p.vy += p.g * dt; const k = p.drag ? Math.max(0, 1 - p.drag * dt) : 1;
        p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      }
    },
    draw(ctx) {
      for (let i = 0; i < limit; i++) {
        const p = pool[i]; if (!p.on || p.kind === 'glow') continue;
        const q = p.life / p.max, grow = 1 - q;
        ctx.globalAlpha = p.a * Math.min(1, q * 1.8); ctx.fillStyle = p.color;
        if (p.kind === 'smoke') { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.6 + grow * 1.5), 0, TAU); ctx.fill(); }
        else if (p.kind === 'dot') { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + q * 0.6), 0, TAU); ctx.fill(); }
        else if (p.kind === 'drop') { dropPath(ctx, p.x, p.y, p.size); ctx.fill(); }
        else if (p.kind === 'heart') { heartPath(ctx, p.x, p.y, p.size * Math.min(1, grow * 6)); ctx.fill(); }
        else if (p.kind === 'star') { starPath(ctx, p.x, p.y, p.size * Math.sin(Math.min(1, grow * 1.2) * Math.PI), 4, 0.3); ctx.fill(); }
        else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size, -p.size * 0.6, p.size * 2, p.size * 1.2); ctx.restore(); }
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < limit; i++) {
        const p = pool[i]; if (!p.on || p.kind !== 'glow') continue;
        const q = p.life / p.max, r = p.size * (0.5 + q * 0.5) * 2.4;
        ctx.globalAlpha = p.a * Math.min(1, q * 2); ctx.drawImage(glowSprite(p.color), p.x - r, p.y - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    },
  };
}
