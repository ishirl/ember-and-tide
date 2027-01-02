// Hand in Hand, the finale. They start in opposite corners, meet on the first floor and need each other on every one after it.
// Floor 1: each one's plate freezes the other one's pool. Floor 2: the boat is on the far side, and later it has to hold the ice.
// Floor 3: two ferries with changed roles; the boat is also the shade that opens the door, and she brings it on through that door.
// Shaft: the same crate rides up with both of them and shades the last door.
export default {
  id: 30, name: 'Hand in Hand', theme: 'crystal', par: 155, links: true,
  hint: 'Ishir walks on lava, Lia on water. What stops one of you, the other can carry you across.',
  map: [
    '####################################', // 0
    '#.........#........................#', // 1
    '#.................d..r..b..........#', // 2
    '#................##................#', // 3
    '#.........#...#####...........3.4..#', // 4
    '#....###############################', // 5
    '#.......#..........................#', // 6
    '#.......#..........................#', // 7
    '#..............b..........r........#', // 8
    '#..................................#', // 9
    '#....#######WWWWWW#####LLLLLL####..#', // 10
    '#....#.............................#', // 11
    '#....#.d...........................#', // 12
    '#....#...........b..........r......#', // 13
    '#....#.............................#', // 14
    '##...####...###WWWWWW#####GGGGGG####', // 15
    '######.............................#', // 16
    '#..................................#', // 17
    '#..........................b.......#', // 18
    '#.....r............b......###......#', // 19
    '#1.......................####....2.#', // 20
    '###WWWWWW#######LLLLLL##############', // 21
  ],
  entities: [
    // Floor 1: he freezes the lava for her, then she freezes the water for him
    { type: 'note', x: 12, y: 16.6, w: 8, text: 'While a plate is down, its pool is ice: safe for both.' },
    { type: 'button', x: 2, y: 20, ch: 'l' },
    { type: 'freeze', x: 16, y: 21, w: 6, ch: 'l' },
    { type: 'button', x: 13, y: 20, ch: 'w' },
    { type: 'freeze', x: 3, y: 21, w: 6, ch: 'w' },
    { type: 'spring', x: 10, y: 20, power: 15.5 },
    // Floor 2: she fetches the boat, brings him over, and the boat stays on the plate
    { type: 'lantern', x: 12, y: 14 },
    { type: 'note', x: 13.5, y: 11.1, w: 7, text: 'A crate in a pool is a boat. Green kills you both.' },
    { type: 'box', x: 22, y: 14, id: 'boat' },
    { type: 'bell', x: 21, y: 12, boxes: ['boat'] },
    { type: 'button', x: 24, y: 14, ch: 'i' },
    { type: 'freeze', x: 26, y: 15, w: 6, ch: 'i' },
    { type: 'spring', x: 34, y: 14, power: 15 },
    // Floor 3: he brings her to the island, she brings him into the beam
    { type: 'lantern', x: 31, y: 9 },
    { type: 'box', x: 20, y: 9, id: 'shade' },
    { type: 'bell', x: 18, y: 7, boxes: ['shade'] },
    { type: 'note', x: 19.6, y: 6.1, w: 8, text: 'Light holds doors shut. Crates block light, people don\'t.' },
    { type: 'laser', x: 13, y: 6, dir: 'down', ch: 'p', invert: true },
    { type: 'receiver', x: 13, y: 9, ch: 's' },
    { type: 'platform', x: 8, y: 8, w: 1, h: 2, dx: 0, dy: -2, ch: 's', invert: true, speed: 4 },
    { type: 'button', x: 5, y: 9, ch: 'p', hold: 90 }, // switches the light off; the hold lets a single person back out
    { type: 'lantern', x: 7, y: 9 },
    // Shaft: the spring is the way back to floor 3. The lift is slow so that the second one off has more than a second to hop after the first.
    { type: 'note', x: 1.1, y: 6.2, w: 3.7, text: 'This lift only rises with both of you on it.' },
    { type: 'platform', x: 2, y: 15, w: 3, h: 0.5, dx: 0, dy: -10, speed: 1, both: true },
    { type: 'spring', x: 1, y: 14, power: 16 },
    // Top: the step keeps the crate in the beam
    { type: 'receiver', x: 9, y: 4, ch: 't' },
    { type: 'platform', x: 10, y: 2, w: 1, h: 2, dx: 0, dy: -2, ch: 't', invert: true, speed: 4 },
    { type: 'laser', x: 9, y: 1, dir: 'down', ch: 'o', invert: true },
    { type: 'button', x: 11, y: 4, ch: 'o', hold: 90 }, // the way back out, should the crate be rung back to floor 3 while one is already through
    { type: 'heart', x: 27, y: 3 },
  ],
};
