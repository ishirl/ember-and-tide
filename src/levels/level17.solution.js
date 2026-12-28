// Proof run for level 17. Crates are looked up by id, everything else by type and cell.
const crate = (c, id) => c.ent(c.L.ents.findIndex((d) => d.type === 'box' && d.id === id));
const boxX = (b) => (b.x + 15) / 32 - 0.5;
const got = (c, x, y) => c.s.gems[c.L.gems.findIndex((g) => g.x === x * 32 + 16 && g.y === y * 32 + 16)];
const lit = (c, x) => c.s.e[c.L.ents.findIndex((d) => d.type === 'lantern' && d.x === x)].lit;
// Is this player standing on the crate?
const on = (p, b) => p.ground && Math.abs(p.y + 44 - b.y) < 2 && Math.abs(p.x + 11 - b.x - 15) < 25;
const stays = (c, fn, n = 20) => { let k = 0; return () => (k = fn() ? k + 1 : 0) > n; };
function* pushRight(c, b, x) { let n = 0; while (boxX(b) < x) { if (++n > 600) throw new Error('crate stuck at ' + boxX(b)); yield 2; } }
// Hop onto a crate that rests or hangs nearby.
function* board(c, b, dx) { yield* c.go(boxX(b) + dx); yield* c.jump(boxX(b)); if (!on(c.p, b)) throw new Error(`missed the crate at ${c.x.toFixed(2)},${c.row.toFixed(2)} crate ${boxX(b).toFixed(2)}`); }
// Keep standing in the middle of the crate until fn is true.
function* rideTo(c, b, fn, max = 2400) { let n = 0; while (!fn()) { if (++n > max) throw new Error(`ride timed out at ${c.x.toFixed(2)}`); const d = boxX(b) - c.x; yield Math.abs(d) > 0.3 ? (d > 0 ? 2 : 1) : 0; } }

// ---- room 1
function* ring1(c) { yield* c.go(1); yield* c.jump(1); yield* c.wait(20); }
function* fly1(c) {
  const b = crate(c, 'pit');
  yield* c.go(4); yield* pushRight(c, b, 6.62); yield* c.go(5.2);
  yield* board(c, b, -1.4);
  yield* rideTo(c, b, () => boxX(b) > 18.4);
  yield* c.run(19.3); yield* c.land(20);
}
// ---- room 2: put the crate into the updraft
function* load2(c) { const b = crate(c, 'step'); if (c.x < 21.6) { yield* c.go(19.8); yield* c.jump(21); yield* c.run(21.8); yield* c.land(23); } yield* c.go(23); yield* pushRight(c, b, 24.62); }
function* climb2(c) {
  const b = crate(c, 'step');
  yield* c.go(23.4); yield* c.until( // wait on the left: a head in the lane would stop the crate
    stays(c, () => boxX(b) > 29.8 && b.y < 15.2 * 32));
  yield* c.run(27); yield* c.land(28.5); yield* c.go(28.5); yield* c.jump(30); if (!on(c.p, b)) throw new Error('missed the step');
  yield* c.go(30); yield* c.jump(31); yield* c.go(31); yield* c.jump(32.2); yield* c.go(32.4);
}
// ---- room 3
function* toFloor3(c) { if (c.row > 11.5) { yield* c.go(31); yield* c.jump(32.2); } yield* c.go(32); yield* c.jump(27.6); }
function* load3(c) { const b = crate(c, 'fly'); yield* c.go(23); yield* pushRight(c, b, 24.62); yield* c.wait(20); }
// Up the first updraft to the control ledge.
function* upLedge(c) {
  yield* c.run(25.9); let n = 0;
  while (c.row > 3.9) { if (++n > 400) throw new Error('no lift, row ' + c.row); yield c.air(26.1); }
  while (!c.p.ground) yield c.toward(28.6);
}
function* boardTop(c) {
  const b = crate(c, 'fly');
  yield* c.until(stays(c, () => b.y < 4.1 * 32)); yield* c.go(28);
  yield* c.jump(boxX(b)); if (!on(c.p, b)) throw new Error(`missed the flying crate ${c.x},${c.row}`);
}
function* flight(c) { const b = crate(c, 'fly'); yield* rideTo(c, b, () => boxX(b) < 8.6 && c.row < 7.2); yield* c.run(7.6); yield* c.land(7); }
// Pilot: high lane until the crate leans on the pillar, let go, wait until it hangs in the second updraft, low lane.
const pinned = (c) => { const b = crate(c, 'fly'); return stays(c, () => boxX(b) < 19.1 && b.y < 4.2 * 32); };
const sunk = (c) => { const b = crate(c, 'fly'); return stays(c, () => boxX(b) < 19.1 && Math.abs(b.y - 7 * 32 - 1) < 2); };
const landed = (c) => { const b = crate(c, 'fly'); return () => boxX(b) < 8.6 && c.ox() < 8.2; };

export function* fire(c) { yield* fire1(c); yield* fireMid(c); yield* fireTop(c); }
export function* water(c) { yield* water1(c); yield* waterMid(c); yield* waterTop(c); }
function* fire1(c) {
  yield* fly1(c);
  yield* c.go(18.9); // clear of the plate until she is aboard
  yield* c.until(() => got(c, 24, 20) && on(c.o, crate(c, 'pit')));
  yield* c.go(20); yield* c.until(() => c.ox() > 18.8);
  yield* c.go(20); yield* c.jump(21.2); yield* c.until(() => lit(c, 21));
}
function* fireMid(c) {
  yield* load2(c);
  yield* climb2(c); yield* c.go(33);
  yield* c.until(() => lit(c, 32) || (c.orow() < 11.2 && c.ox() > 30.8));
  yield* c.go(32.4); yield* c.until(() => lit(c, 32));
}
function* fireUp(c) {
  // the red gem in the cave
  yield* toFloor3(c);
  yield* c.run(23.6); yield* c.land(23); yield* c.jump(21.6); yield* c.go(17); yield* c.jump(15.8);
  yield* c.go(15.6); yield* c.jump(12); yield* c.go(3); yield* c.go(12); yield* c.jump(15.6); yield* c.go(15.8); yield* c.jump(17.4);
  yield* c.run(22.6); yield* c.land(23);
  yield* load3(c); yield* upLedge(c); yield* c.go(31.6); yield* boardTop(c);
}
function* fireTop(c) {
  yield* fireUp(c); yield* flight(c);
  // now he is the pilot
  yield* c.go(6); yield* c.until(() => on(c.o, crate(c, 'fly')) && c.orow() < 3.2, 3600);
  yield* c.go(5); yield* c.until(pinned(c));
  yield* c.go(6); yield* c.until(sunk(c));
  yield* c.go(7); yield* c.until(landed(c));
  yield* c.go(5.2); yield* c.jump(3.4); yield* c.until(() => c.ent(c.L.ents.findIndex((d) => d.type === 'heart')).got);
  yield* c.exit();
}
function* water1(c) {
  yield* c.go(2); yield* c.until(() => on(c.o, crate(c, 'pit')));
  yield* c.go(3); yield* c.until(() => c.ox() > 18.8);
  // white gem and her blue gem at the bottom of the pit
  yield* c.run(7.6); yield* c.land(9.2); yield* c.go(24); yield* c.go(10.4); yield* c.jump(9); yield* c.go(8.4); yield* c.jump(6.6);
  yield* ring1(c); yield* fly1(c);
  yield* c.go(20); yield* c.until(() => lit(c, 21));
}
function* waterMid(c) {
  yield* c.until(stays(c, () => crate(c, 'step').y < 15.2 * 32));
  if (c.x < 20.5) { yield* c.go(19.8); yield* c.jump(21); } yield* c.go(22);
  yield* c.until(() => c.ox() > 30.8 && c.orow() < 11.2);
  // the crate has dropped to the floor in the corner: ring it back and load it again
  yield* c.go(22.4); yield* c.jump(21); yield* c.run(20.3); yield* c.land(19); yield* c.go(19); yield* c.jump(19); yield* c.wait(20);
  yield* load2(c); yield* climb2(c);
  yield* c.until(() => lit(c, 32));
}
function* pilotRight(c, letGo) { // letGo: release the low lane too early, at this column
  yield* toFloor3(c); yield* upLedge(c); yield* c.go(28.3);
  yield* c.until(() => on(c.o, crate(c, 'fly')) && c.orow() < 3.2, 3600);
  yield* c.go(33); yield* c.until(pinned(c));
  yield* c.run(27.4); yield* c.land(24); yield* c.go(23.2); yield* c.jump(22); yield* c.until(sunk(c));
  yield* c.go(22);
  if (letGo) { yield* c.until(() => boxX(crate(c, 'fly')) < letGo); yield* c.go(24); return; }
  yield* c.until(landed(c));
}
function* waterTop(c) {
  yield* pilotRight(c);
  // her turn: the bell brings the crate back
  yield* c.run(22.6); yield* c.land(23); yield* c.go(24); yield* upLedge(c); yield* c.go(30); yield* c.jump(30); yield* c.wait(20);
  yield* c.run(27.4); yield* c.land(23); yield* load3(c); yield* upLedge(c); yield* boardTop(c);
  yield* flight(c);
  yield* c.go(5.2); yield* c.jump(3.8); yield* c.until(() => c.ent(c.L.ents.findIndex((d) => d.type === 'heart')).got);
  yield* c.exit();
}

// ---- plausible mistakes
const alive = (c, n) => c.s.deaths >= n && c.s.status === 'play';
export const mistakes = {
  // Lia lets go of the first wind too early: crate and Ishir drop into the pit. Climb out, ring the bell, try again.
  pilotLetsGoOverThePit: {
    *fire(c) {
      const b = crate(c, 'pit');
      yield* c.go(4); yield* pushRight(c, b, 6.62); yield* c.go(5.2); yield* board(c, b, -1.4);
      yield* rideTo(c, b, () => c.row > 18.5);
      yield* c.wait(30); yield* c.go(boxX(b) > c.x ? 10.4 : c.x);
      if (c.x > 10.6) { yield* c.go(boxX(b) + 1.2); yield* c.jump(boxX(b) - 1.4); yield* c.go(10.4); }
      yield* c.jump(9); yield* c.go(8.4); yield* c.jump(6.6); yield* ring1(c); yield* fire(c);
    },
    *water(c) { yield* c.go(2); yield* c.until(() => on(c.o, crate(c, 'pit'))); yield* c.go(3); yield* c.until(() => boxX(crate(c, 'pit')) > 12.6); yield* c.go(2); yield* c.until(() => Math.abs(boxX(crate(c, 'pit')) - 5) < 0.1 && c.o.ground && c.orow() < 16.1); yield* water(c); },
  },
  // Lia lets go while the step crate is still flying; Ishir shoves it into the corner, where it is no use. Back to the bell.
  stepCrateInTheCorner: {
    *fire(c) {
      const b = crate(c, 'step');
      yield* fire1(c); yield* load2(c); yield* c.go(23.4); yield* c.until(stays(c, () => boxX(b) > 26.5 && b.y > 16 * 32));
      yield* c.run(25.2); yield* c.land(26.4); yield* c.go(26.4); yield* pushRight(c, b, 29.9); yield* c.wait(30);
      yield* c.run(22.8); yield* c.go(22.6); yield* c.jump(21); yield* c.run(20.3); yield* c.land(19); yield* c.go(19); yield* c.jump(19); yield* c.wait(20);
      if (Math.abs(boxX(b) - 24) > 0.1) throw new Error('the bell did not help');
      yield* fireMid(c); yield* fireTop(c);
    },
    *water(c) {
      const b = crate(c, 'step');
      yield* water1(c); yield* c.until(stays(c, () => b.y < 15.2 * 32)); yield* c.go(19.8); yield* c.jump(21); yield* c.go(22);
      yield* c.until(() => boxX(b) > 27); yield* c.go(22.4); yield* c.jump(21); yield* c.until(() => Math.abs(boxX(b) - 24) < 0.1); yield* waterMid(c); yield* waterTop(c);
    },
  },
  // Lia releases the low lane while Ishir is above the goo, and he steps off the crate into it.
  // A death after the second lantern: both go on from there.
  dropIntoTheGoo: {
    *fire(c) {
      yield* fire1(c); yield* fireMid(c); yield* fireUp(c); yield* rideTo(c, crate(c, 'fly'), () => c.row > 9.5);
      yield* c.wait(30); while (c.s.deaths === 0) yield c.toward(14.4);
      yield* c.until(() => alive(c, 1)); yield* c.wait(20); yield* fireTop(c);
    },
    *water(c) { yield* water1(c); yield* waterMid(c); yield* pilotRight(c, 13.9); yield* c.until(() => alive(c, 1)); yield* c.wait(20); yield* waterTop(c); },
  },
};
