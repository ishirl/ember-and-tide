// Shade. Light holds the doors shut here; a crate (or a shut door) in the beam makes shade and lets them open.
// Bottom (right): one crate, one beam, one door. Middle (left): an airlock. Door A stands in the light that holds door B, so only one of
// them is open at a time; the one who is through holds a shutter for the other, who brings the only crate along: it is the step up to the ledge.
// Top (right): two lanes, one crate, three beams. Lia shades his door, drops him the crate, he shades hers; but her open door lets the
// light through to the last one, so it has to fall shut behind her again.
const slit = (x, y) => [{ type: 'platform', x, y, w: 0.3, h: 1, dx: 0, dy: 0 }, { type: 'platform', x: x + 0.7, y, w: 0.3, h: 1, dx: 0, dy: 0 }]; // light passes, feet and crates don't fall in
export default {
  id: 25, name: 'Shade', theme: 'light', par: 125, links: true,
  hint: "Light holds doors shut, crates make shade. Lava is safe for Ishir, water for Lia.",
  map: [
    '####################################', // 0
    '#......................#.....#.....#', // 1
    '#............................#.....#', // 2
    '#.....b..#..............b....#.....#', // 3
    '#..##WWWW####.###..##.####...#.....#', // 4
    '#..............#....#........#..d..#', // 5: the block over the lava lets Ishir and a crate pass, but nobody riding on it
    '#..................r...............#', // 6
    '#.........r....................3.4.#', // 7
    '####..##########LLLLL###############', // 8
    '####.........#......#..............#', // 9
    '####.........#......#..............#', // 10
    '#######...b..#......#..r...........#', // 11
    '#######............................#', // 12
    '#######............................#', // 13
    '##########WW##########LL#########..#', // 14
    '#################################..#', // 15
    '#................#.................#', // 16
    '#................#.......r.........#', // 17
    '#..........b..r..#......###...b....#', // 18
    '#....................##......d.....#', // 19
    '#.1.2................##............#', // 20
    '####################################', // 21
  ],
  entities: [
    // Bottom: show
    { type: 'note', x: 3.9, y: 16.1, w: 8.9, text: "Light holds this door shut. Crates make shade, people don't." },
    { type: 'laser', x: 13, y: 16, dir: 'down' },
    { type: 'receiver', x: 13, y: 20, ch: 'a' },
    { type: 'box', x: 8, y: 20, id: 'k0' },
    { type: 'platform', x: 17, y: 19, w: 1, h: 2, dx: 0, dy: -2, ch: 'a', invert: true },
    { type: 'bell', x: 2, y: 18, boxes: ['k0'] },
    { type: 'note', x: 3.2, y: 17.9, w: 5.6, text: 'Jump into the bell: crates go back.' },
    { type: 'fan', x: 33, y: 12, w: 2, h: 9 },
    // Middle: use. Both doors sink, so that nobody can prop them open with their head.
    { type: 'lantern', x: 31, y: 13 },
    { type: 'box', x: 28, y: 13, id: 'k' },
    { type: 'bell', x: 30, y: 11, boxes: ['k'] },
    { type: 'laser', x: 25, y: 9, dir: 'down' },
    { type: 'receiver', x: 25, y: 13, ch: 'b' },
    { type: 'platform', x: 20, y: 12, w: 1, h: 2, dx: 0, dy: 2, ch: 'b', invert: true, speed: 3 },
    { type: 'laser', x: 21, y: 13, dir: 'left' },
    { type: 'receiver', x: 14, y: 13, ch: 'c' },
    { type: 'platform', x: 13, y: 12, w: 1, h: 2, dx: 0, dy: 2, ch: 'c', invert: true, speed: 3 },
    { type: 'note', x: 14.6, y: 9.4, w: 5, text: 'A shut door makes shade too.' },
    { type: 'button', x: 9, y: 13, ch: 'd' },
    { type: 'platform', x: 22.2, y: 9.1, w: 1.5, h: 0.5, dx: 2.1, dy: 0, ch: 'd', speed: 3 },
    { type: 'note', x: 8.3, y: 9.3, w: 4.4, text: 'Too high to jump without a crate.' },
    { type: 'fan', x: 4, y: 6, w: 0.7, h: 5 },
    // Top: twist
    { type: 'lantern', x: 7, y: 7 }, // the two winds on this side are narrow: next to them one can drop back down
    { type: 'fan', x: 1, y: 2, w: 0.7, h: 6 },
    { type: 'box', x: 11, y: 3, id: 'x' },
    { type: 'bell', x: 10, y: 1, boxes: ['x'] },
    { type: 'laser', x: 13, y: 1, dir: 'down' }, ...slit(13, 4),
    { type: 'receiver', x: 13, y: 7, ch: 'e' },
    { type: 'note', x: 8.4, y: 5.1, w: 4.4, text: 'This light shines through both floors.' },
    { type: 'platform', x: 15, y: 6, w: 1, h: 2, dx: 0, dy: -2, ch: 'e', invert: true },
    { type: 'platform', x: 18.3, y: 4, w: 0.7, h: 1, dx: 0, dy: 0 },
    { type: 'laser', x: 21, y: 1, dir: 'down' }, ...slit(21, 4),
    { type: 'receiver', x: 21, y: 7, ch: 'f' },
    { type: 'platform', x: 23, y: 2, w: 1, h: 2, dx: 0, dy: -2, ch: 'f', invert: true },
    { type: 'laser', x: 22, y: 3, dir: 'right' },
    { type: 'receiver', x: 28, y: 3, ch: 'g' },
    { type: 'platform', x: 29, y: 6, w: 1, h: 2, dx: 0, dy: -2, ch: 'g', invert: true },
    { type: 'heart', x: 27, y: 6 },
  ],
};
