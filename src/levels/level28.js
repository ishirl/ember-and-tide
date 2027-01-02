// Leapfrog. Two lanes, one above the other: a plate in one lane works a gate or a stone in the other one.
// Room 1 (bottom left): gate for the lower lane, then the bridge for the upper lane. Nothing kills.
// Room 2 (bottom right): Lia has to go two ahead for Ishir's first stone, then step back for his second; his last plate brings her over.
// Room 3 (top, right to left): Ishir below holds the bridge for Lia and the crate; the crate drops to his level and takes over a plate;
// then they change lanes, because her door is below and his above.
// Whoever falls off the upper lane lands in a pool of their own colour or on dry floor and walks back to the steps.
// Ishir's and Lia's stones stay for `hold` steps after a plate is left (there is a note about it).
const H = 75;
export default {
  id: 28, name: 'Leapfrog', theme: 'jungle', par: 95, links: true,
  hint: 'Whatever you step on moves something in the other lane. Look at what your partner needs next.',
  map: [
    '####################################', // 0
    '###########........######.........##', // 1
    '########..............##...........#', // 2
    '####...............................#', // 3
    '#..................................#', // 4
    '#..................................#', // 5
    '#...........d......................#', // 6
    '#.....r..............b.............#', // 7
    '#.3................................#', // 8
    '#######......###....#####....###...#', // 9
    '#..................................#', // 10
    '#.....b..........#....r............#', // 11
    '#.4..............#......#..........#', // 12
    '#####LLL#############LLL########...#', // 13
    '#..................................#', // 14
    '#......................b...........#', // 15
    '#d..r......................b.......#', // 16
    '#...##....##....WW#....#########...#', // 17
    '#.................r................#', // 18
    '###.....b.....#...............r....#', // 19
    '###12.........#....................#', // 20
    '####################WWW######GGG####', // 21
  ],
  entities: [
    // Room 1
    { type: 'note', x: 4.1, y: 14.1, w: 7.6, text: 'A plate works in the OTHER lane. One up, one down!' },
    { type: 'button', x: 5, y: 16, ch: 'A', hold: H },
    { type: 'platform', x: 10, y: 18, w: 1, h: 3, dx: 0, dy: 3, ch: 'A', speed: 3 },
    { type: 'button', x: 11, y: 20, ch: 'B', hold: H },
    { type: 'platform', x: 4, y: 17.1, w: 2, h: 0.5, dx: 2, dy: 0, ch: 'B' },
    { type: 'platform', x: 10, y: 17.1, w: 2, h: 0.5, dx: -2, dy: 0, ch: 'B' },
    { type: 'lantern', x: 12, y: 20 },
    // Room 2: C = bridge (three plates below), P = stone in the water, Q = stone in the goo
    { type: 'note', x: 12.3, y: 14.1, w: 6.6, text: 'Falling is safe for Lia here. Ishir needs his stones.' },
    { type: 'note', x: 22.6, y: 18.1, w: 7.4, text: 'Green hurts you both. Stones wait a moment after you step off.' },
    { type: 'button', x: 18, y: 16, ch: 'Q', hold: H },
    { type: 'button', x: 24, y: 16, ch: 'P', hold: H },
    { type: 'button', x: 17, y: 20, ch: 'C', hold: H },
    { type: 'button', x: 24, y: 20, ch: 'C', hold: H },
    { type: 'button', x: 32, y: 20, ch: 'C', hold: H },
    { type: 'platform', x: 17, y: 17.1, w: 2, h: 0.5, dx: 2, dy: 0, ch: 'C' },
    { type: 'platform', x: 23, y: 17.1, w: 2, h: 0.5, dx: -2, dy: 0, ch: 'C' },
    { type: 'platform', x: 20, y: 21.3, w: 3, h: 0.5, dx: 0, dy: -0.5, ch: 'P' },
    { type: 'platform', x: 29, y: 21.3, w: 3, h: 0.5, dx: 0, dy: -0.5, ch: 'Q' },
    // way up
    { type: 'fan', x: 33, y: 5, w: 2, h: 16 },
    { type: 'lantern', x: 29, y: 12 },
    // Room 3: E = bridge for Lia and the crate, F = Lia's stone, G = Ishir's bridge (6 wide: 4 can be jumped up here)
    // The step at column 24 keeps a crate that was dropped on the right from being pushed along the lower lane to plate G.
    { type: 'bell', x: 31, y: 6, boxes: ['c'] },
    { type: 'note', x: 24.2, y: 4.6, w: 6.4, text: 'Crates hold plates too. The bell brings this one back.' },
    { type: 'box', x: 29, y: 8, id: 'c' },
    { type: 'button', x: 14, y: 12, ch: 'E', hold: H },
    { type: 'platform', x: 21, y: 9, w: 4, h: 0.5, dx: 4, dy: 0, ch: 'E', speed: 3 },
    { type: 'button', x: 18, y: 12, ch: 'G', hold: H },
    { type: 'platform', x: 4, y: 9.1, w: 3, h: 0.5, dx: 3, dy: 0, ch: 'G' },
    { type: 'platform', x: 13, y: 9.1, w: 3, h: 0.5, dx: -3, dy: 0, ch: 'G' },
    { type: 'button', x: 14, y: 8, ch: 'F', hold: H },
    { type: 'platform', x: 5, y: 13.3, w: 3, h: 0.5, dx: 0, dy: -0.5, ch: 'F' },
    { type: 'note', x: 4, y: 4.6, w: 6.4, text: 'Doors: Ishir up here, Lia down below.' },
    { type: 'heart', x: 15, y: 7 },
  ],
};
