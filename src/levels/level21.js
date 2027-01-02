// Level 21, "Ferry". A crate pushed through a pool is a boat: whoever can wade pushes, the other one rides.
// Room 1 (bottom): over the lava, over the water. Room 2 (middle, right to left): the boat waits on the island, carries both of them,
// and has to end up on the island's plate. Room 3 (top, left to right): the boat's last berth is beyond a gate that somebody must hold open.
// The pools are 6 wide under a low roof, so they can't be jumped, not even from a crate parked half way.
// Kerbs (thin platforms) keep the crate off the walls and shafts: there is always room to stand behind it.
// Still, a crate shoved into a pool that only the partner can wade may be out of reach: whoever is left on the island rings the bell.
const kerb = (x, y) => ({ type: 'platform', x, y: y + 0.75, w: 1, h: 0.25, dx: 0, dy: 0, color: '#8a7f6c' });
export default {
  id: 21, name: 'Ferry', theme: 'jungle', par: 235, links: true,
  hint: 'A crate is a boat. Ishir can push it through lava, Lia through water, and the other one rides on top.',
  map: [
    '####################################', // 0
    '#..................................#', // 1
    '#............................d.....#', // 2
    '#...3...4.........r................#', // 3
    '#######################...##########', // 4
    '#......######...#######...##########', // 5
    '#..........................#.......#', // 6
    '#........r.........b..............b#', // 7
    '#..................................#', // 8
    '#..####WWWWWW###LLLLLL#####WWWWWW###', // 9
    '#..#################################', // 10
    '#.......#....######....######......#', // 11
    '#.......#..........................#', // 12
    '#..............r.........b.........#', // 13
    '#..................................#', // 14
    '#############WWWWWW####LLLLLL####..#', // 15
    '#################################..#', // 16
    '#......######....######............#', // 17
    '#...........................d......#', // 18
    '#.........b.........r..............#', // 19
    '#..1.2.............................#', // 20
    '#######LLLLLL####WWWWWW#############', // 21
  ],
  entities: [
    // Room 1
    kerb(1, 20),
    { type: 'box', x: 6, y: 20, id: 'one' },
    { type: 'bell', x: 1, y: 18, boxes: ['one'] },
    { type: 'note', x: 2.3, y: 17.1, w: 4.6, text: 'Lava burns Lia. Water puts Ishir out.' },
    { type: 'note', x: 13.1, y: 17.1, w: 3.9, text: 'A crate floats. One of you can ride.' },
    { type: 'lantern', x: 29, y: 20 },
    kerb(32, 20),
    { type: 'spring', x: 33, y: 20, power: 16 },
    { type: 'spring', x: 34, y: 20, power: 16 },
    // Room 2: plate on the island, gate on the far bank
    kerb(32, 14),
    { type: 'box', x: 20, y: 14, id: 'two' },
    { type: 'button', x: 21, y: 14, ch: 'A' },
    { type: 'bell', x: 19, y: 12, boxes: ['two'] },
    { type: 'note', x: 20.1, y: 11.1, w: 2.8, text: 'The bell brings the crate back.' },
    { type: 'note', x: 29.2, y: 11.1, w: 5.4, text: 'The gate only stays open while the plate is held.' },
    kerb(9, 14),
    { type: 'platform', x: 8, y: 13, w: 1, h: 2, dx: 0, dy: -2, ch: 'A' },
    { type: 'lantern', x: 5, y: 14 },
    { type: 'spring', x: 1, y: 14, power: 16 },
    { type: 'spring', x: 2, y: 14, power: 16 },
    // Room 3: plate B holds the gate, plate C runs the lift.
    // The ceiling is low on both sides of the shaft (row 5): a lift parked half way can't be boarded from the floor and used as a step.
    kerb(3, 8),
    { type: 'box', x: 14, y: 8, id: 'three' },
    { type: 'button', x: 13, y: 8, ch: 'B' },
    { type: 'bell', x: 15, y: 6, boxes: ['three'] },
    { type: 'platform', x: 27, y: 7, w: 1, h: 2, dx: 0, dy: -2, ch: 'B' },
    { type: 'button', x: 33, y: 8, ch: 'C' },
    kerb(34, 8),
    { type: 'platform', x: 23, y: 4, w: 3, h: 0.25, dx: 0, dy: 4.75, ch: 'C', auto: true, wait: 120 },
    { type: 'note', x: 28.3, y: 6.05, w: 6.4, text: 'The lift runs while this plate is held.' },
    { type: 'heart', x: 13, y: 2 },
  ],
};
