// Fire holds, water leads through gate A and up lift B; then they alternate.
const at = (c, k, y) => () => Math.abs(c.ent(k).y / 32 - y) < 0.01; // platform k has arrived at row y
export const fire = function* (c) {
  // gate A: hold it for water, then follow
  yield* c.go(8); yield* c.until(() => c.ox() > 15.5 && c.on('a')); yield* c.go(9.5);
  yield* c.until(at(c, 2, 17)); yield* c.go(20);
  // lift B: call it down, let go once water stands on it
  yield* c.until(() => c.ox() > 32.4 && c.orow() > 19.9 && at(c, 5, 21)()); yield* c.go(24);
  yield* c.run(28); yield* c.jump(31);                    // over the water pool
  yield* c.until(at(c, 5, 21)); yield* c.go(33.3);
  yield* c.until(() => c.row < 15.1); yield* c.go(29.3);  // upstairs
  yield* c.jump(28); yield* c.go(28); yield* c.jump(30.4); yield* c.go(32); // gem in the nook
  yield* c.go(30.3); yield* c.jump(28); yield* c.go(27.2); yield* c.jump(25); c.say('upper route');
  // gate C for water, then her lever frees gate D
  yield* c.go(15); yield* c.until(() => c.ox() < 12.5 && c.orow() > 15.9); yield* c.until(at(c, 9, 9));
  yield* c.go(9); // lift E
  yield* c.until(() => c.ox() < 2.6 && c.orow() > 15.9 && at(c, 11, 17)()); yield* c.go(7.4);
  yield* c.jump(6); yield* c.go(6); yield* c.jump(8.4); yield* c.go(9.5);
  yield* c.until(() => c.ent(12).got);
  yield* c.run(17.2); yield* c.jump(20.7); yield* c.go(29);   // goo, then onto lift G
  yield* c.until(() => c.row < 3.1); yield* c.go(26);         // water sent it up
  yield* c.until(() => at(c, 15, 8)() && c.ox() > 28.4 && c.ox() < 29.6 && c.orow() > 6.9); yield* c.go(24); // fetch her
  yield* c.until(() => c.orow() < 3.1 && c.ox() < 27);
  yield* c.run(9.6); yield* c.jump(5.8); yield* c.exit();
};
export const water = function* (c) {
  yield* c.go(10.5); yield* c.until(at(c, 2, 17)); yield* c.go(16);
  yield* c.until(() => c.ox() > 13.5); yield* c.go(23);
  yield* c.run(25); yield* c.jump(28.4); yield* c.go(31);
  yield* c.until(at(c, 5, 21)); yield* c.go(33.3);
  yield* c.until(() => c.row < 15.1); yield* c.go(30);
  yield* c.until(() => c.ox() > 32.4 && c.orow() > 19.9 && at(c, 5, 21)()); yield* c.go(29.1); // let go, he rides up
  yield* c.jump(28); yield* c.go(25); yield* c.go(15.6); c.say('waiting at gate C');
  yield* c.until(at(c, 7, 13)); yield* c.go(9); // lever D
  yield* c.go(6); yield* c.jump(6); yield* c.go(4.6);
  yield* c.until(at(c, 11, 17)); yield* c.go(2);
  yield* c.until(() => c.row < 12.1); yield* c.go(3.9);
  yield* c.jump(5); yield* c.go(5); yield* c.jump(3); yield* c.go(2); yield* c.go(2.8);
  yield* c.jump(5.5); yield* c.go(6); yield* c.jump(8.4); yield* c.go(10.5);
  yield* c.until(() => c.ent(12).got);
  yield* c.run(17.2); yield* c.jump(20.7); yield* c.go(31.5);
  yield* c.until(() => c.ox() > 28.4 && c.ox() < 29.6 && c.orow() > 6.9); yield* c.go(33.8); // lever on: he goes up
  yield* c.until(() => c.orow() < 3.1 && c.ox() < 27); yield* c.go(31.7);  // lever off: lift comes back
  yield* c.until(at(c, 15, 8)); yield* c.go(29);
  yield* c.until(() => c.row < 3.1); yield* c.go(26); c.say('both upstairs');
  yield* c.run(13.9); yield* c.jump(9.8); yield* c.exit();
};
