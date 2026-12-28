// Proof run for level 18. Portals and the crate are looked up by cell, never by index.
const ent = (c, type, x, y) => c.ent(c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y));
const crate = (c) => c.ent(c.L.ents.findIndex((d) => d.type === 'box'));
const crateX = (c) => (crate(c).x + 15) / 32 - 0.5;
const heart = (c) => c.ent(c.L.ents.findIndex((d) => d.type === 'heart'));
const lit = (c, x, y) => ent(c, 'lantern', x, y).lit;
// Which chamber is somebody in? Used the way a player looks across at the partner.
const ROOMS = { start: [1, 17, 12, 20], nook: [14, 17, 19, 20], crate: [21, 17, 34, 20], lower: [1, 9, 18, 16], hall: [1, 5, 23, 8.2], fork: [25, 5, 34, 8.2],
  lava: [20, 9, 34, 12.2], pool: [20, 13, 34, 16.2], home: [1, 0, 14, 4.2], lamp: [16, 0, 23, 4.2], gemA: [25, 0, 29, 4.2], gemB: [31, 0, 34, 4.2] };
const inside = (x, row, name) => { const [a, b, d, e] = ROOMS[name]; return x > a - 0.6 && x < d + 0.6 && row > b && row < e + 0.4; };
const me = (c, name) => inside(c.x, c.row, name);
const other = (c, name) => inside(c.ox(), c.orow(), name);
// Walk into a portal at x until it has taken us to `room`, then stand still.
function* enter(c, x, room, max = 600) {
  let n = 0; while (!me(c, room)) { if (++n > max) throw new Error(`${c.i ? 'water' : 'fire'}: never reached ${room} from ${c.x.toFixed(1)},${c.row.toFixed(1)}`); yield c.toward(x); }
  while (!c.p.ground) yield 0;
}
// Rise in the big fan and step off into the hall on the side of x.
function* fan(c, x) { yield* c.go(x < 16 ? 16.3 : 16.7); yield* c.until(() => c.row < 8.2); while (!c.p.ground || c.p.wind) yield c.toward(x); yield* c.go(x); }

function* fireA(c) {
  yield* c.until(() => c.o.x > 14 * 32); // she looks into the nook first, he follows
  yield* enter(c, 11, 'nook'); yield* c.go(17); yield* enter(c, 15, 'start');
  yield* c.go(9.5);
  yield* c.until(() => c.on('start') && other(c, 'start'));
  yield* enter(c, 11, 'lower');
  yield* c.go(13);
  yield* c.until(() => lit(c, 12, 16));
}
function* waterA(c) {
  yield* enter(c, 11, 'nook'); yield* c.go(18); yield* c.until(() => c.s.gems[c.L.gems.findIndex((g) => g.kind === 'r' && g.y > 600)]);
  yield* c.until(() => other(c, 'start')); yield* enter(c, 15, 'start');
  yield* c.go(7);
  yield* c.until(() => other(c, 'lower') && c.on('start') && Math.abs(c.ox() - 13) < 0.5);
  yield* c.go(9);
  yield* c.until(() => c.on('start')); yield* enter(c, 11, 'lower');
  yield* c.until(() => lit(c, 12, 16));
}
// behind the crate, pushing it into the portal
function* push(c) { let n = 0; while (crate(c).y > 17 * 32 && crateX(c) > 20) { if (++n > 900) throw new Error('fire: crate stuck'); yield 1; } }
function* behind(c) { yield* c.go(crateX(c) - 1.4); yield* c.jump(crateX(c)); yield* c.jump(crateX(c) + 1.4); }
function* fireB(c) {
  yield* c.go(9); yield* c.until(() => !c.on('crate'));
  yield* enter(c, 3, 'crate');
  yield* behind(c); yield* c.go(33);
  yield* c.until(() => c.on('crate'));
  yield* push(c);
  yield* c.until(() => c.on('wind'));
  yield* enter(c, 21, 'lower'); // after it, on to the shelf
  yield* c.go(5); yield* c.run(6.2); yield* c.land(7.5);
  yield* fan(c, 20); 
}
function* waterB(c) {
  yield* c.go(15);
  yield* c.until(() => other(c, 'crate')); yield* c.go(7);
  yield* c.until(() => c.on('wind') && other(c, 'lower') && c.orow() > 14);
  yield* c.go(14.5); yield* c.until(() => other(c, 'hall'));
  yield* fan(c, 19);
}
function* heartAndLantern(c, x) {
  yield* c.go(x); yield* c.until(() => heart(c).got);
  // back over the fan
  while (!(c.x < 15 && c.p.ground)) yield 1;
  yield* c.go(c.i ? 10.5 : 11.5); yield* c.until(() => lit(c, 11, 8));
}
export function* fireC(c) {
  yield* c.go(4.5); yield* enter(c, 2, 'fork'); yield* c.go(31.5);
  yield* c.until(() => c.on('loop')); yield* enter(c, 33, 'lava');
  yield* c.go(23.5); yield* enter(c, 21, 'gemB'); yield* c.go(33.5); yield* enter(c, 32, 'lava'); yield* c.go(23);
  yield* c.until(() => c.on('far')); yield* enter(c, 21, 'lamp');
  yield* c.go(20.5); yield* enter(c, 17, 'gemA'); yield* c.go(28); yield* enter(c, 26, 'lamp'); yield* c.go(18.3);
  yield* c.until(() => other(c, 'hall')); yield* c.go(19);
  yield* c.until(() => other(c, 'home') && c.on('home'));
  yield* enter(c, 17, 'home'); yield* c.exit();
}
export function* waterC(c) {
  yield* c.go(5); yield* c.go(7); yield* c.until(() => other(c, 'lava'));
  yield* c.go(4.5); yield* enter(c, 2, 'fork'); yield* c.go(30); yield* enter(c, 33, 'pool');
  yield* c.go(23); yield* c.until(() => other(c, 'lava') && c.ox() < 24 && c.s.gems[c.L.gems.findIndex((g) => g.kind === 'd' && g.x > 1000 && g.y < 200)]);
  yield* c.go(21); yield* c.until(() => other(c, 'lamp'));
  yield* enter(c, 33, 'fork'); yield* c.go(28); yield* c.until(() => !c.on('short')); yield* enter(c, 26, 'hall'); yield* c.go(4);
  yield* c.until(() => c.on('short')); yield* enter(c, 2, 'home');
  yield* c.go(9); yield* c.until(() => other(c, 'home')); yield* c.exit();
}
// ---- plausible mistakes; each one has to end in a win ----
const until = (c, room) => c.until(() => other(c, room));
const drop = function* (c, x) { yield* c.go(x); yield* c.until(() => me(c, 'hall') && c.p.ground); };
// The crate comes out on the lower floor, Lia uses it on the plate down there, and the bell has to bring it back.
function* fireLow(c) {
  yield* c.go(9); yield* c.until(() => !c.on('crate'));
  yield* enter(c, 3, 'crate'); yield* behind(c); yield* push(c); yield* c.go(23);
  yield* c.until(() => c.on('crate') && crateX(c) > 5);
  yield* c.wait(60); yield* c.until(() => crateX(c) > 26 && !c.on('crate')); yield* enter(c, 21, 'lower'); yield* fireB(c);
}
function* waterLow(c) {
  yield* c.go(9); yield* c.until(() => other(c, 'crate')); yield* c.until(() => crateX(c) < 5.6 && crateX(c) > 4.4 && Math.abs(crate(c).vx) < 0.01); yield* c.wait(30);
  yield* c.go(crateX(c) + 1.4); yield* c.jump(crateX(c)); yield* c.jump(crateX(c) - 1.2);
  while (crateX(c) < 7) yield 2;
  yield* c.wait(90); yield* c.jump(crateX(c)); yield* c.jump(crateX(c) + 1.4);
  yield* c.go(9); yield* c.jump(9); yield* c.until(() => crateX(c) > 26);
  yield* until(c, 'lower'); yield* waterB(c);
}
// He shoves the crate into the far corner of its room and has to ring for it.
function* fireCorner(c) {
  yield* c.go(9); yield* c.until(() => !c.on('crate')); yield* enter(c, 3, 'crate');
  let n = 0; while (crateX(c) < 33.9 && ++n < 600) yield 2;
  yield* c.go(31); yield* c.jump(31); yield* c.until(() => crateX(c) < 28);
  yield* c.go(33); yield* c.until(() => c.on('crate')); yield* push(c); yield* c.until(() => c.on('wind')); yield* enter(c, 21, 'lower');
  yield* c.go(5); yield* c.run(6.2); yield* c.land(7.5); yield* fan(c, 20);
}
// Lia takes the long way herself and walks into the lava: both start again at the hall lantern.
function* waterLava(c) {
  yield* c.go(4.5); yield* enter(c, 2, 'fork'); yield* c.go(31.5); yield* c.until(() => c.on('loop')); yield* enter(c, 33, 'lava');
  while (c.s.deaths === 0) yield 1;
  yield* c.until(() => c.s.status === 'play'); yield* c.go(10.5); yield* waterC(c);
}
function* fireLava(c) { yield* c.go(7); yield* c.until(() => c.s.deaths > 0 && c.s.status === 'play'); yield* c.go(11.5); yield* fireC(c); }
// He leaves the top through the hole before she is home; she gets home, finds herself alone there and jumps back down. Then all over.
function* fireEarly(c) {
  yield* c.go(4.5); yield* enter(c, 2, 'fork'); yield* c.go(31.5); yield* c.until(() => c.on('loop')); yield* enter(c, 33, 'lava');
  yield* c.go(23); yield* c.until(() => c.on('far')); yield* enter(c, 21, 'lamp'); yield* c.go(20); yield* c.go(18.3);
  yield* until(c, 'hall'); yield* c.go(19); yield* until(c, 'home'); yield* c.go(20); yield* drop(c, 22.5);
  yield* until(c, 'hall'); while (!(c.x < 15 && c.p.ground)) yield 1; yield* c.go(11.5); yield* fireC(c);
}
function* waterEarly(c) {
  yield* c.go(7); yield* until(c, 'lava'); yield* c.go(4.5); yield* enter(c, 2, 'fork'); yield* c.go(30); yield* enter(c, 33, 'pool'); yield* c.go(21);
  yield* until(c, 'lamp'); yield* enter(c, 33, 'fork'); yield* c.go(28); yield* c.until(() => !c.on('short')); yield* enter(c, 26, 'hall'); yield* c.go(4);
  yield* c.until(() => c.on('short')); yield* enter(c, 2, 'home'); yield* c.go(9); yield* until(c, 'hall'); yield* c.go(11.5); yield* drop(c, 13.5); yield* c.go(10.5); yield* waterC(c);
}
const run = (A, B, x, C) => function* (c) { yield* A(c); yield* B(c); yield* heartAndLantern(c, x); yield* C(c); };
export const mistakes = {
  'crate on the wrong plate': { fire: run(fireA, fireLow, 22, fireC), water: run(waterA, waterLow, 20, waterC) },
  'crate in the corner': { fire: run(fireA, fireCorner, 22, fireC), water: run(waterA, waterB, 20, waterC) },
  'Lia takes the long way and dies after the lantern': { fire: run(fireA, fireB, 22, fireLava), water: run(waterA, waterB, 20, waterLava) },
  'he leaves the top too early': { fire: run(fireA, fireB, 22, fireEarly), water: run(waterA, waterB, 20, waterEarly) },
};
export function* fire(c) { yield* fireA(c); yield* fireB(c); yield* heartAndLantern(c, 22); yield* fireC(c); }
export function* water(c) { yield* waterA(c); yield* waterB(c); yield* heartAndLantern(c, 20); yield* waterC(c); }
