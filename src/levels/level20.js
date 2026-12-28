// Level 20, "Together". They start at opposite ends of the map and every room brings them closer.
// Top to bottom: 1 each sees the other's code, 2 twin mirror crates (only a body can hold one still),
// 3 a portal that needs its own crate as a key, 4 stones only the partner sees, then the lift that waits for both.
export default {
  id: 20, name: 'Together', theme: 'crystal', par: 125,
  hint: 'What one of you pushes moves for both of you, unless somebody stands in its way.',
  map: [
    '####################################', // 0
    '#............#...........#.........#', // 1
    '#..........r.#...........#.........#', // 2
    '#............#b..........#.3.4.....#', // 3
    '#1...........#..........2######....#', // 4
    '##..################..#########....#', // 5
    '#...............#.............#....#', // 6
    '#...............#.............#....#', // 7
    '#.........r.....#.........b...#....#', // 8
    '#...............#.............#....#', // 9
    '#............#..#..#..........#..d.#', // 10
    '##############..#..############....#', // 11
    '#........#...#................#....#', // 12
    '#........#...#...........d....#....#', // 13
    '#........#...#................#....#', // 14
    '#..########<<######........rb.#....#', // 15
    '#..######################GG####....#', // 16
    '#..................................#', // 17
    '#..................................#', // 18
    '#..................................#', // 19
    '#...............rb......../#########', // 20
    '########GGGGGGGG##GGGGGGGG##########', // 21
  ],
  entities: [
    // Room 1: three plates each. The order for hers is on his wall, for his on hers, and only the wrong one of them sees it.
    { type: 'button', x: 5, y: 4, ch: 'i1', sym: 'sun' },
    { type: 'button', x: 8, y: 4, ch: 'i2', sym: 'moon' },
    { type: 'button', x: 11, y: 4, ch: 'i3', sym: 'star' },
    { type: 'code', x: 2, y: 2, seq: ['i1', 'i3', 'i2'], ch: 'ishir' },
    { type: 'platform', x: 2, y: 5, w: 2, h: 0.5, dx: 2, dy: 0, ch: 'ishir' },
    { type: 'button', x: 15, y: 4, ch: 'l1', sym: 'leaf' },
    { type: 'button', x: 18, y: 4, ch: 'l2', sym: 'wave' },
    { type: 'button', x: 23, y: 4, ch: 'l3', sym: 'heart' },
    { type: 'code', x: 21, y: 2, seq: ['l2', 'l1', 'l3'], ch: 'lia' },
    { type: 'platform', x: 20, y: 5, w: 2, h: 0.5, dx: -2, dy: 0, ch: 'lia' },
    { type: 'sign', x: 5, y: 2, sym: 'wave', see: 'fire' },
    { type: 'sign', x: 7, y: 2, sym: 'leaf', see: 'fire' },
    { type: 'sign', x: 9, y: 2, sym: 'heart', see: 'fire' },
    { type: 'sign', x: 14, y: 2, sym: 'sun', see: 'water' },
    { type: 'sign', x: 16, y: 2, sym: 'star', see: 'water' },
    { type: 'sign', x: 18, y: 2, sym: 'moon', see: 'water' },
    // Room 2: his crate has to go right, hers left, but they always move the same way. The walls alone never give the right distance.
    { type: 'box', x: 5, y: 10, twin: 't', mirror: '/', id: 'his' },
    { type: 'box', x: 25, y: 10, twin: 't', mirror: '\\', id: 'hers' },
    { type: 'laser', x: 1, y: 10, dir: 'right' },
    { type: 'receiver', x: 9, y: 6, ch: 'm1' },
    { type: 'laser', x: 29, y: 10, dir: 'left' },
    { type: 'receiver', x: 22, y: 6, ch: 'm2' },
    { type: 'bell', x: 2, y: 8, boxes: ['his', 'hers'] },
    { type: 'bell', x: 28, y: 8, boxes: ['his', 'hers'] },
    { type: 'platform', x: 14, y: 11, w: 2, h: 0.5, dx: -2, dy: 0, ch: ['m1', 'm2'], mode: 'and' },
    { type: 'platform', x: 17, y: 11, w: 2, h: 0.5, dx: 2, dy: 0, ch: ['m1', 'm2'], mode: 'and' },
    { type: 'button', x: 14, y: 14, ch: ['m1', 'm2'] }, // whoever is down first can hold the hatches for the other
    // Room 3: the portal leads to a small chamber; the plate in there sends it on to the closed room at the far left, where the wind is switched.
    // So one goes ahead, the crate is blown after them, takes the place on the plate and lets the last one through.
    { type: 'lantern', x: 16, y: 14 },
    { type: 'bell', x: 16, y: 12, boxes: ['key'] },
    { type: 'box', x: 22, y: 15, id: 'key' },
    { type: 'portal', x: 29, y: 15, x2: 12, y2: 14, x3: 8, y3: 14, ch: 's', boxes: true },
    { type: 'button', x: 10, y: 14, ch: 's' },
    { type: 'fan', x: 24, y: 15, w: 6, h: 1, dir: 'right', boxes: true, ch: 'w' },
    { type: 'button', x: 7, y: 14, ch: 'w' },
    // the floor only opens for two
    { type: 'button', x: 3, y: 14, ch: 'f', who: 'fire', hold: 75 },
    { type: 'lantern', x: 4, y: 14 },
    { type: 'button', x: 5, y: 14, ch: 'l', who: 'water', hold: 75 },
    { type: 'platform', x: 1, y: 15, w: 2, h: 0.5, dx: 2, dy: 0, ch: ['f', 'l'], mode: 'and' },
    { type: 'button', x: 4, y: 20, ch: ['f', 'l'] },
    // Room 4: he sees the first stones, she sees the others
    { type: 'platform', x: 10, y: 20.5, w: 2, h: 0.5, dx: 0, dy: 0, see: 'fire' },
    { type: 'platform', x: 13, y: 20.5, w: 2, h: 0.5, dx: 0, dy: 0, see: 'fire' },
    { type: 'platform', x: 19, y: 20.5, w: 2, h: 0.5, dx: 0, dy: 0, see: 'water' },
    { type: 'platform', x: 23, y: 20.5, w: 2, h: 0.5, dx: 0, dy: 0, see: 'water' },
    // The last lift waits for both. Whoever steps off first holds a bridge out for the other, because the lift sinks again.
    { type: 'platform', x: 31, y: 19.75, w: 4, h: 0.5, dx: 0, dy: -15.75, speed: 1.5, both: true },
    { type: 'button', x: 30, y: 3, ch: 'top', hold: 120 },
    { type: 'platform', x: 27, y: 5, w: 4, h: 0.5, dx: 4, dy: 0, speed: 8, ch: 'top' },
    { type: 'heart', x: 32, y: 3 },
  ],
};
