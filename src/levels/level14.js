// Level 14, "Hall of Mirrors". The players push the mirrors themselves.
// Bottom: (a) bend one beam; (b) an airlock: the height of the mirror on the lift decides which gate is lit.
// Middle, two storeys: (c) one beam, three receivers. The same two crates first send the light right (lift up for Ishir), then left and up
// through slits in the floor, where he bends it on: for his own gate, and at last back down to open Lia's.
// Top: the last beam has no mirror there; bring one up on the lift.
const slit = (x, y) => [{ type: 'platform', x, y, w: 0.3, h: 1, dx: 0, dy: 0 }, { type: 'platform', x: x + 0.7, y, w: 0.3, h: 1, dx: 0, dy: 0 }]; // light passes, feet and crates don't fall in
export default {
  id: 14, name: 'Hall of Mirrors', theme: 'light', par: 125,
  hint: 'Push the mirrors into the light. One beam can only be in one place, so take turns, Ishir and Lia.',
  map: [
    '####################################', // 0
    '#......................#...........#', // 1
    '#......................#...........#', // 2
    '#.............r...b....#....d......#', // 3
    '#.............................3.4..#', // 4
    '#.........................../#######', // 5
    '#..##...######LL##WW#####GG#########', // 6
    '#...........#......................#', // 7
    '#...........#......................#', // 8
    '#..........................d.......#', // 9
    '#.......r..............r...........#', // 10
    '#...####.#######.###LLLLLL....#....#', // 11
    '#...#..............................#', // 12
    '#...#..............................#', // 13
    '#..................................#', // 14
    '#..b.........b.....................#', // 15
    '###############################....#', // 16
    '#...........#..........#...#.......#', // 17
    '#...........#..............#.......#', // 18
    '#.........................r........#', // 19
    '#.12.................b.............#', // 20
    '####################################', // 21
  ],
  entities: [
    // (a) one beam, one mirror
    { type: 'laser', x: 1, y: 20, dir: 'right' },
    { type: 'box', x: 6, y: 20, mirror: '/', id: 'a' },
    { type: 'bell', x: 4, y: 18, boxes: ['a'] },
    { type: 'receiver', x: 9, y: 17, ch: 'a' },
    { type: 'platform', x: 12, y: 19, w: 1, h: 2, dx: 0, dy: -2, ch: 'a' },
    // (b) airlock: mirror low = first gate, mirror high = second gate. The kerb stops the crate, not feet or light.
    { type: 'laser', x: 18, y: 17, dir: 'down' },
    { type: 'box', x: 15, y: 20, mirror: '\\', id: 'b' },
    { type: 'bell', x: 14, y: 18, boxes: ['b'] },
    { type: 'platform', x: 18, y: 21, w: 1, h: 0.5, dx: 0, dy: -2, ch: 'lift' },
    { type: 'platform', x: 19, y: 20.8, w: 0.4, h: 0.2, dx: 0, dy: 0 },
    { type: 'receiver', x: 22, y: 20, ch: 'low' },
    { type: 'platform', x: 23, y: 19, w: 1, h: 2, dx: 0, dy: 2, ch: 'low' }, // sinks, so that nobody can prop it open with their head
    { type: 'button', x: 24, y: 20, ch: 'lift' },
    { type: 'receiver', x: 26, y: 18, ch: 'high' },
    { type: 'platform', x: 27, y: 19, w: 1, h: 2, dx: 0, dy: 2, ch: 'high' },
    { type: 'button', x: 29, y: 20, ch: 'lift' },
    { type: 'fan', x: 31, y: 13, w: 2, h: 8 }, // up here, down again to the right of it
    { type: 'lantern', x: 30, y: 15 },
    // (c) downstairs: Lia's two mirrors
    { type: 'laser', x: 20, y: 12, dir: 'down' },
    { type: 'box', x: 18, y: 15, mirror: '\\', id: 'm1' },
    { type: 'box', x: 22, y: 15, mirror: '/', id: 'm2' },
    { type: 'bell', x: 11, y: 13, boxes: ['m1', 'm2'] },
    { type: 'receiver', x: 24, y: 12, ch: 'up' },
    // (both lifts stop half a tile short of the shaft walls, so that nobody bumps their head on the ceiling)
    { type: 'platform', x: 26.5, y: 16, w: 3, h: 0.5, dx: 0, dy: -5, ch: 'up' },
    // upstairs: Ishir's two mirrors
    ...slit(16, 11), ...slit(8, 11), ...slit(3, 11),
    { type: 'box', x: 18, y: 10, mirror: '\\', id: 'm3' },
    { type: 'bell', x: 22, y: 8, boxes: ['m3'] },
    { type: 'receiver', x: 13, y: 10, ch: 'mid' },
    { type: 'platform', x: 12, y: 9, w: 1, h: 2, dx: 0, dy: -2, ch: 'mid' },
    { type: 'box', x: 10, y: 10, mirror: '\\', id: 'm4' },
    { type: 'bell', x: 11, y: 8, boxes: ['m4'] },
    { type: 'mirror', x: 3, y: 10, a: '/' },
    { type: 'receiver', x: 3, y: 13, ch: 'down' },
    { type: 'platform', x: 4, y: 14, w: 1, h: 2, dx: 0, dy: -2, ch: 'down' },
    { type: 'fan', x: 1, y: 9, w: 2, h: 7 },
    // the top. The last light has no mirror of its own: fetch one from below, one rides with it while the other throws the lever.
    { type: 'platform', x: 5.5, y: 11, w: 2.5, h: 0.5, dx: 0, dy: -5, speed: 1, ch: 'top' },
    { type: 'lever', x: 4, y: 10, ch: 'top' },
    { type: 'heart', x: 3, y: 5 },
    { type: 'bell', x: 2, y: 3, boxes: ['m4'] }, // over the hole that leads back down to where the crate waits
    { type: 'lantern', x: 9, y: 5 },
    { type: 'laser', x: 11, y: 1, dir: 'down' },
    { type: 'receiver', x: 22, y: 5, ch: 'home' },
    { type: 'platform', x: 23, y: 4, w: 1, h: 2, dx: 0, dy: -2, ch: 'home' },
  ],
};
