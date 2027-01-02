// Proof run for level 26. Chambers are boxes on the map: [x0, row0, x1, row1].
const ROOMS = { start: [1, 15, 10, 20], n: [12, 15, 22, 20], low: [24, 15, 27, 20], lowC: [31, 15, 34, 20],
  b0: [1, 11, 10, 14], lock: [12, 11, 18, 14], out: [20, 10, 34, 14],
  p: [22, 6, 34, 9.3], mid: [14, 6, 20, 9], left: [1, 6, 5, 9], e: [7, 6, 12, 9],
  top: [27, 1, 34, 4], home: [15, 1, 25, 4], dry: [9, 1, 13, 4], far: [1, 1, 5, 4] };
const inside = (x, row, name) => { const [a, b, d, e] = ROOMS[name]; return x > a - 0.6 && x < d + 0.6 && row > b - 0.1 && row < e + 0.4; };
const me = (c, name) => inside(c.x, c.row, name);
const other = (c, name) => inside(c.ox(), c.orow(), name);
const got = (c, type) => c.L.ents.every((d, k) => d.type !== type || c.ent(k).got);
const lit = (c, x) => c.ent(c.L.ents.findIndex((d) => d.type === 'lantern' && d.x === x)).lit;
// Stay at the lantern until it has been lit for a moment (online, the first glimpse of the partner is a guess).
function* light(c, x) { let n = 0; yield* c.until(() => (n = lit(c, x) ? n + 1 : 0) > 15, 3600); }
// Walk into the portal at x until it has brought us to `room`, then stop.
function* enter(c, x, room, max = 600) {
  let n = 0; while (!me(c, room)) { if (++n > max) throw new Error(`${c.i ? 'water' : 'fire'}: never reached ${room} from ${c.x.toFixed(1)},${c.row.toFixed(1)}`); yield c.toward(x); }
  while (!c.p.ground) yield 0;
}
// Wait until the partner stands still on the plate at x in `room`.
const holds = (c, room, x, ch) => c.until(() => other(c, room) && Math.abs(c.ox() - x) < 0.5 && Math.abs(c.o.vx) < 0.1 && c.on(ch), 3600);
const sees = (c, room) => c.until(() => other(c, room), 3600);

// ---- room 1
export function* fire1(c) {
  yield* c.go(1); yield* c.jump(1); yield* c.go(3);
  yield* holds(c, 'n', 14, 'a'); yield* enter(c, 10, 'n'); yield* c.go(17);
  yield* light(c, 16);
}
export function* water1(c) {
  yield* c.go(6); yield* c.jump(6);
  yield* holds(c, 'start', 3, 'a'); yield* enter(c, 10, 'n'); yield* c.go(14);
  yield* sees(c, 'n'); yield* c.go(15); yield* light(c, 16);
}
// ---- room 2
const goo = function* (c, from, to) { yield* c.go(from); yield* c.jump(to); };
function* up(c) { yield* c.go(29.8); yield* c.jump(31.7); yield* c.go(31); yield* c.jump(28); yield* c.go(28); }
function* stairs(c) { yield* up(c); yield* c.jump(25.8, 10); }
function* fire2(c, there) { // there = already upstairs
  if (!there) yield* enter(c, 22, 'b0');
  yield* c.go(9); yield* holds(c, 'b0', 5, 'b'); yield* c.go(13); yield* goo(c, 13, 17);
  yield* holds(c, 'n', 19, 'c'); yield* c.go(22); yield* c.go(29.8); yield* c.jump(32); yield* enter(c, 34, 'lowC');
  yield* c.go(32); yield* c.jump(32); yield* c.go(25);
  yield* sees(c, 'lock'); yield* enter(c, 34, 'out'); yield* c.go(29.8); yield* c.land(); yield* c.go(24);
  yield* sees(c, 'out'); yield* c.go(27); yield* light(c, 27);
}
function* water2(c, there) {
  if (!there) { yield* sees(c, 'b0'); yield* enter(c, 22, 'b0'); } yield* c.go(3); yield* c.jump(3); yield* c.go(5);
  yield* sees(c, 'lock'); yield* enter(c, 1, 'n'); yield* c.go(19);
  yield* holds(c, 'low', 25, 'b'); yield* enter(c, 22, 'b0'); yield* c.go(9); yield* c.go(13); yield* goo(c, 13, 17);
  yield* holds(c, 'out', 24, 'c'); yield* c.go(25); yield* c.jump(25); yield* c.go(28); yield* light(c, 27);
}
// ---- room 3
function* fire3(c) {
  yield* stairs(c);
  yield* enter(c, 22, 'mid'); yield* c.go(17); yield* c.until(() => got(c, 'heart')); yield* fire3b(c);
}
function* fire3b(c) { // stands on d in the middle
  yield* sees(c, 'e'); yield* enter(c, 20, 'p'); yield* c.go(24);
  yield* sees(c, 'home'); yield* enter(c, 22, 'mid'); yield* enter(c, 14, 'left'); yield* c.go(4);
  yield* holds(c, 'far', 3, 'd'); yield* c.go(9);
  yield* holds(c, 'home', 17, 'e'); yield* enter(c, 12, 'top');
  yield* goo(c, 32.4, 28.6); yield* c.go(28); yield* c.jump(28); yield* c.go(24); yield* c.exit();
}
function* water3(c) {
  yield* up(c); yield* c.jump(31.5); yield* c.go(31); yield* c.jump(28); yield* c.go(28); yield* c.jump(25.8, 10); // white gem over the stairs
  yield* sees(c, 'mid'); yield* enter(c, 22, 'mid'); yield* c.go(18); yield* c.until(() => got(c, 'heart'));
  yield* enter(c, 14, 'left'); yield* c.until(() => c.on('d')); yield* water3b(c);
}
function* water3b(c) { // gate d is open
  yield* c.go(9); yield* holds(c, 'p', 24, 'e'); yield* enter(c, 12, 'top'); yield* goo(c, 32.4, 28.6); yield* c.go(23);
  yield* holds(c, 'left', 4, 'f'); yield* c.go(12); yield* c.go(3);
  yield* holds(c, 'e', 9, 'f'); yield* c.go(17);
  yield* c.until(() => c.ox() < 25 && other(c, 'home'), 3600); yield* c.exit();
}
export function* fire(c) { yield* fire1(c); yield* fire2(c); yield* fire3(c); }
export function* water(c) { yield* water1(c); yield* water2(c); yield* water3(c); }
// ---- plausible mistakes; each one has to end in a win ----
// Lia goes ahead in room 2, but she can't get past the lava.
function* waterAhead(c) { yield* enter(c, 22, 'b0'); yield* c.go(9); yield* holds(c, 'b0', 5, 'b'); yield* c.go(13); yield* goo(c, 13, 17); yield* holds(c, 'n', 19, 'c'); yield* c.go(22); yield* c.go(29.8); yield* c.jump(32); yield* enter(c, 34, 'lowC'); yield* c.go(31.6); }
function* fireBehind(c) { yield* sees(c, 'b0'); yield* enter(c, 22, 'b0'); yield* c.go(5); yield* sees(c, 'lock'); yield* enter(c, 1, 'n'); yield* c.go(19); yield* sees(c, 'lowC'); }
// ... and they walk all the way back
function* waterBack(c) { yield* c.wait(40); yield* enter(c, 34, 'out'); yield* c.go(29.8); yield* c.land(); yield* c.go(20.5); yield* holds(c, 'n', 19, 'c'); yield* goo(c, 17, 13); yield* holds(c, 'b0', 5, 'b'); yield* c.go(9); yield* c.go(5); yield* water2b(c); }
function* fireBack(c) { yield* sees(c, 'lock'); yield* enter(c, 22, 'b0'); yield* c.go(5); yield* sees(c, 'b0'); yield* fire2b(c); }
function* fire2b(c) { yield* c.go(9); yield* fire2(c, true); }
function* water2b(c) { yield* water2(c, true); }
const again = function* (c) { yield* c.until(() => c.s.deaths > 0 && c.s.status === 'play', 3600); };
// ... or she tries the lava
function* waterLava(c) { yield* waterAhead(c); while (!c.s.deaths) yield 1; yield* again(c); yield* water2(c); }
function* fireLava(c) { yield* fireBehind(c); yield* again(c); yield* fire2(c); }
// Ishir goes ahead in room 3 and walks into the water (death after the second lantern).
function* fireWet(c) {
  yield* stairs(c); yield* enter(c, 22, 'mid'); yield* enter(c, 14, 'left'); yield* holds(c, 'mid', 17, 'd'); yield* c.go(9);
  yield* holds(c, 'p', 24, 'e'); yield* enter(c, 12, 'top'); yield* goo(c, 32.4, 28.6); yield* c.go(23);
  yield* holds(c, 'left', 4, 'f'); yield* c.go(12); while (!c.s.deaths) yield 1; yield* again(c); yield* fire3(c);
}
function* waterWet(c) {
  yield* stairs(c); yield* enter(c, 22, 'mid'); yield* c.go(17); yield* sees(c, 'e'); yield* enter(c, 20, 'p'); yield* c.go(24);
  yield* sees(c, 'home'); yield* enter(c, 22, 'mid'); yield* enter(c, 14, 'left'); yield* c.go(4); yield* again(c); yield* water3(c);
}
// One stands in the gateway and keeps the gate up, so both slip through; inside, the third plate lets them out again one by one.
const inGate = (c, x) => c.until(() => Math.abs(c.ox() - x) < 0.2 && Math.abs(c.o.vx) < 0.1, 3600);
function* fireProp(c) {
  yield* enter(c, 22, 'b0'); yield* c.go(9); yield* holds(c, 'b0', 5, 'b'); yield* c.go(11); yield* sees(c, 'lock'); yield* c.wait(20); yield* c.go(12.6);
  yield* holds(c, 'lock', 17, 'b'); yield* c.go(5); yield* c.until(() => other(c, 'b0') && c.ox() < 9.5); yield* fire2b(c);
}
function* waterSlip(c) {
  yield* sees(c, 'b0'); yield* enter(c, 22, 'b0'); yield* c.go(5); yield* inGate(c, 11); yield* c.go(13); yield* goo(c, 13, 17); yield* c.go(17);
  yield* holds(c, 'b0', 5, 'b'); yield* goo(c, 16.2, 13); yield* c.go(9); yield* water2b(c);
}
function* fireSlip(c) { // the same at gate d, where Lia stands in the gateway
  yield* stairs(c); yield* enter(c, 22, 'mid'); yield* c.go(17); yield* c.until(() => got(c, 'heart')); yield* inGate(c, 6); yield* enter(c, 14, 'left'); yield* c.go(8.6);
  yield* holds(c, 'e', 11, 'd'); yield* c.go(4); yield* enter(c, 1, 'mid'); yield* c.go(17); yield* fire3b(c);
}
function* waterProp(c) {
  yield* stairs(c); yield* sees(c, 'mid'); yield* enter(c, 22, 'mid'); yield* c.go(18); yield* c.until(() => got(c, 'heart')); yield* enter(c, 14, 'left'); yield* c.until(() => c.on('d')); yield* c.go(6);
  yield* sees(c, 'e'); yield* c.until(() => c.ox() > 8.3); yield* c.go(11); yield* sees(c, 'left'); yield* sees(c, 'mid'); yield* water3b(c);
}
const run = (...parts) => function* (c) { for (const f of parts) yield* f(c); };
export const mistakes = {
  'Lia goes ahead in room 2 and both walk back': { fire: run(fire1, fireBehind, fireBack, fire3), water: run(water1, waterAhead, waterBack, water3) },
  'Lia tries the lava': { fire: run(fire1, fireLava, fire3), water: run(water1, waterLava, water3) },
  'Ishir goes ahead in room 3 and dies in the water': { fire: run(fire1, fire2, fireWet), water: run(water1, water2, waterWet) },
  'both slip through gate b together and get out again': { fire: run(fire1, fireProp, fire3), water: run(water1, waterSlip, water3) },
  'both slip through gate d together and get out again': { fire: run(fire1, fire2, fireSlip), water: run(water1, water2, waterProp) },
};
