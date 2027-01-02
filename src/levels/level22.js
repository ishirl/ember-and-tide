// Level 22, "Special Delivery". A wall splits the map; every room has one crate, and both of you need it.
// The counter in the middle lets crates through underneath, people not. Plates blow the crate to the partner's side.
// Room 1 (bottom): he sends it, she climbs. Room 2: he needs it last, and has to hold her gate himself meanwhile.
// Room 3: she needs it last, because only her wind drops it on the plate that carries both of you home.
// The lanes cover the floor from ledge to ledge, so a crate can never get stuck and no bell is needed.
export default {
  id: 22, name: 'Special Delivery', theme: 'wind', par: 170, links: true,
  hint: 'One crate for two. Wind blows it to the other side, from anywhere on the floor.',
  map: [
    '####################################', // 0
    '#..................................#', // 1
    '#....r........3.....4........b.....#', // 2
    '#..###LLL##################WWW###..#', // 3
    '#................#.................#', // 4
    '#...........r....#....b............#', // 5
    '####........................d...####', // 6
    '####..........#######...........####', // 7
    '####............................####', // 8
    '############WW#######LL#############', // 9
    '#................#.................#', // 10
    '#......d....r....#....b............#', // 11
    '#####.........................######', // 12
    '#####.........#######.........######', // 13
    '#####.........................######', // 14
    '############WW#######LL#############', // 15
    '#................#.................#', // 16
    '#...r............#.................#', // 17
    '####.............#....b........#####', // 18
    '######........#######..........#####', // 19
    '######..1...............2......#####', // 20
    '####################################', // 21
  ],
  entities: [
    // Room 1
    { type: 'box', x: 10, y: 20, id: 'one' },
    { type: 'button', x: 15, y: 18, ch: 'A' },
    { type: 'fan', x: 6, y: 20, w: 18, h: 1, dir: 'right', boxes: true, ch: 'A' },
    { type: 'portal', x: 2, y: 17, x2: 16, y2: 12 },
    { type: 'portal', x: 33, y: 17, x2: 18, y2: 12 },
    { type: 'note', x: 7, y: 16.3, w: 6, text: "Crates fit under the counter. People don't." },
    { type: 'note', x: 25.5, y: 16.3, w: 5, text: 'Three high: nobody can jump that.' },
    // Room 2
    { type: 'lantern', x: 17, y: 12 },
    { type: 'box', x: 9, y: 14, id: 'two' },
    { type: 'button', x: 14, y: 12, ch: 'B' },
    { type: 'fan', x: 5, y: 14, w: 21, h: 1, dir: 'right', boxes: true, ch: 'B' },
    { type: 'button', x: 6, y: 14, ch: 'D' },
    { type: 'platform', x: 32, y: 10, w: 1, h: 2, dx: 0, dy: -2, ch: 'D' },
    { type: 'button', x: 31, y: 11, ch: 'C' },
    { type: 'fan', x: 9, y: 14, w: 21, h: 1, dir: 'left', boxes: true, ch: 'C' },
    { type: 'portal', x: 2, y: 11, x2: 16, y2: 6 },
    { type: 'portal', x: 33, y: 11, x2: 18, y2: 6 },
    { type: 'note', x: 23, y: 10.3, w: 7, text: 'Wind takes the crate from anywhere on the floor.' },
    // Room 3
    { type: 'lantern', x: 17, y: 6 },
    { type: 'box', x: 30, y: 8, id: 'three' },
    { type: 'button', x: 20, y: 6, ch: 'F' },
    { type: 'button', x: 32, y: 5, ch: 'F' },
    { type: 'fan', x: 9, y: 8, w: 23, h: 1, dir: 'left', boxes: true, ch: 'F' },
    { type: 'button', x: 3, y: 5, ch: 'E' },
    { type: 'fan', x: 4, y: 8, w: 22, h: 1, dir: 'right', boxes: true, ch: 'E' },
    { type: 'button', x: 9, y: 8, ch: 'K' }, // one further left and he could jump from the crate on it to his ledge
    { type: 'fan', x: 1, y: 1, w: 1, h: 5, ch: 'K' },
    { type: 'fan', x: 34, y: 1, w: 1, h: 5, ch: 'K' },
    { type: 'note', x: 6.3, y: 6.2, w: 7, text: 'While this plate is down, wind lifts you both home.' },
    { type: 'heart', x: 17, y: 2 },
  ],
};
