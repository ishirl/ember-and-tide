// Two Keys: red plates (who fire) and blue plates (who water).
// a/b = stairs of floor 1, f/w = gatehouse, c/d = bridges of floor 3, x = crate pit, liftF/liftW = the lift's keys,
// m/n = bridges of floor 4, kf/kw = the last gates.
export default {
  id: 9, name: 'Two Keys', theme: 'jungle', par: 105,
  hint: 'Red plates only know Ishir, blue plates only know Lia. The path you can walk alone may be the wrong one.',
  map: [
    '####################################',
    '#.......b........d.........r.......#',
    '#..................................#',
    '#...............4..3...............#',
    '#............/########\\............#',
    '#...####LL################WW####...#',
    '#....#.....###........###.....#....#',
    '###.....r..................b.....###',
    '###..............................###',
    '###########LLL##....##WWW###########',
    '#.......###......d.......###.......#',
    '#........r................b........#',
    '#..................................#',
    '#..#####WWW#.##########.#LLL#####..#',
    '#..###......####....####......###..#',
    '##................................##',
    '##................................##',
    '###LLL#...################...#WWW###',
    '#.b.......######....######.......r.#',
    '#.......#..................#.......#',
    '###\\....#.......1..2.......#..../###',
    '#############WWW####LLL#############',
  ],
  entities: [
    // Floor 1: each key opens the other one's stairs
    { type: 'button', x: 12, y: 20, ch: 'b', who: 'water' },
    { type: 'button', x: 23, y: 20, ch: 'a', who: 'fire' },
    { type: 'platform', x: 10, y: 19, w: 1, h: 2, dx: 0, dy: -2, ch: 'a', speed: 8 },
    { type: 'platform', x: 25, y: 19, w: 1, h: 2, dx: 0, dy: -2, ch: 'b', speed: 8 },
    // (a gate shows only the symbol of its first channel, so each pair of gates lists them in opposite order)
    // Floor 2: the gatehouse needs both keys; both kinds of plate in all three rooms, so nobody can be locked in.
    // The upstairs plates also carry a and b, so whoever strays behind a floor-1 gate can be let out again
    { type: 'button', x: 13, y: 16, ch: ['w', 'b', 'a'], who: 'water', hold: 150 },
    { type: 'button', x: 11, y: 16, ch: ['f', 'b'], who: 'fire', hold: 150 },
    { type: 'button', x: 17, y: 16, ch: ['w', 'a'], who: 'water', hold: 150 },
    { type: 'button', x: 18, y: 16, ch: ['f', 'b'], who: 'fire', hold: 150 },
    { type: 'button', x: 22, y: 16, ch: ['f', 'a', 'b'], who: 'fire', hold: 150 },
    { type: 'button', x: 24, y: 16, ch: ['w', 'a'], who: 'water', hold: 150 },
    { type: 'platform', x: 15, y: 15, w: 1, h: 2, dx: 0, dy: -2, ch: ['f', 'w'], mode: 'and', speed: 3 },
    { type: 'platform', x: 20, y: 15, w: 1, h: 2, dx: 0, dy: -2, ch: ['w', 'f'], mode: 'and', speed: 3 },
    { type: 'heart', x: 17, y: 15 },
    // Floor 3: bridges rise a little out of the pools (tiles hide anything level with the floor);
    // the crate goes in the left pit; the lift wants fire, water and the crate
    { type: 'button', x: 5, y: 12, ch: 'c', who: 'fire', hold: 60 },
    { type: 'button', x: 30, y: 12, ch: 'd', who: 'water', hold: 60 },
    { type: 'platform', x: 8, y: 13.5, w: 3, h: 0.5, dx: 0, dy: -0.7, ch: ['d', 'x'], speed: 1 },
    { type: 'platform', x: 25, y: 13.5, w: 3, h: 0.5, dx: 0, dy: -0.7, ch: ['c', 'x'], speed: 1 },
    { type: 'button', x: 12, y: 13, ch: 'x' },
    { type: 'button', x: 23, y: 13, ch: 'x' },
    { type: 'box', x: 14, y: 12 },
    { type: 'button', x: 17, y: 12, ch: 'liftW', who: 'water', hold: 180 },
    { type: 'button', x: 18, y: 12, ch: 'liftF', who: 'fire', hold: 180 },
    // The lift is two platforms in one place: the first answers the call plates upstairs (so nobody is left behind and
    // the shaft can be crossed), the second the two keys and the crate
    { type: 'platform', x: 16, y: 12.9, w: 4, h: 0.5, dx: 0, dy: -3.9, ch: 'call', speed: 2 },
    { type: 'platform', x: 16, y: 12.9, w: 4, h: 0.5, dx: 0, dy: -3.9, ch: ['x', 'liftF', 'liftW'], mode: 'and', speed: 2 },
    { type: 'button', x: 15, y: 8, ch: 'call', hold: 240 },
    { type: 'button', x: 20, y: 8, ch: 'call', hold: 240 },
    // Floor 4: Lia must cross the lava and Ishir the water, each on a bridge the other one holds
    { type: 'button', x: 21, y: 8, ch: 'm', who: 'fire', hold: 60 },
    { type: 'platform', x: 11, y: 9.5, w: 3, h: 0.5, dx: 0, dy: -0.7, ch: 'm', speed: 1 },
    { type: 'button', x: 9, y: 8, ch: 'n', who: 'water', hold: 60 },
    { type: 'platform', x: 22, y: 9.5, w: 3, h: 0.5, dx: 0, dy: -0.7, ch: 'n', speed: 1 },
    { type: 'button', x: 26, y: 8, ch: 'm', who: 'fire', hold: 60 }, // lets Lia back if both cross at once
    { type: 'button', x: 6, y: 8, ch: 'kw', who: 'water', hold: 150 },
    { type: 'button', x: 29, y: 8, ch: 'kf', who: 'fire', hold: 150 },
    // behind the gates one player alone can open both for the other
    { type: 'button', x: 4, y: 8, ch: ['kw', 'kf'], who: 'water', hold: 150 },
    { type: 'button', x: 31, y: 8, ch: ['kf', 'kw'], who: 'fire', hold: 150 },
    { type: 'platform', x: 5, y: 7, w: 1, h: 2, dx: 0, dy: -2, ch: ['kf', 'kw'], mode: 'and', speed: 3 },
    { type: 'platform', x: 30, y: 7, w: 1, h: 2, dx: 0, dy: -2, ch: ['kw', 'kf'], mode: 'and', speed: 3 },
  ],
};
