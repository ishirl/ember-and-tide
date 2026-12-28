// Level 18, "The Long Way Home". Portals that lead somewhere else while a plate is pressed: whoever stands on the plate
// rewires the other's way, never their own. Nothing here is a lever, so the only things that can be left in a bad state are
// the crate (two bells) and the players (every chamber has a way back while the partner is free to walk).
// a (bottom left)  white: nook, or on to the crate room. It falls out of the ceiling there, so the start is left for good.
// b (left, middle) brown: the crate has to come out on the shelf, where the belt takes it to the plate of the big fan.
// c (right + top)  blue, magenta, green, red: Ishir walks the loop, Lia works the wires, then each brings the other home.
export default {
  id: 18, name: 'The Long Way Home', theme: 'crystal', par: 100,
  hint: 'While you stand on a plate, its portal leads your partner somewhere else.',
  map: [
    '####################################', // 0
    '#..............#........#.....#....#', // 1
    '#..............#........#.....#....#', // 2
    '#..............#........#.....#....#', // 3
    '#.3..4.........#....r...#...d.#..d.#', // 4
    '#############..#######..############', // 5
    '#.......................#..........#', // 6
    '#.......................#..........#', // 7
    '#....b..............r...#......b...#', // 8
    '################..##################', // 9
    '#..................#...............#', // 10
    '#..................#...............#', // 11
    '#....r.............#......r........#', // 12
    '##<<<#.............#####LLLL########', // 13
    '#..................#...............#', // 14
    '#..................#...............#', // 15
    '#..............b...#.......b.......#', // 16
    '##>>>###################WWWW########', // 17
    '#............#......#..............#', // 18
    '#............#......#..............#', // 19
    '#.1..2.......#...rb.#............d.#', // 20
    '####################################', // 21
  ],
  entities: [
    // a: one plate, two exits; a second plate on the far side brings the partner along
    { type: 'portal', x: 11, y: 20, x2: 15, y2: 20, x3: 11, y3: 11, ch: 'start', color: '#ffffff' },
    { type: 'button', x: 7, y: 20, ch: 'start' },
    { type: 'button', x: 13, y: 16, ch: 'start' },
    { type: 'lantern', x: 12, y: 16 },
    // b: down here the crate is only good for the wrong plate; up there the belt carries it to the right one
    { type: 'portal', x: 21, y: 20, x2: 3, y2: 16, x3: 4, y3: 12, ch: 'crate', boxes: true, color: '#9a5518' },
    { type: 'button', x: 7, y: 16, ch: 'crate' },
    { type: 'box', x: 27, y: 20, id: 'c' },
    { type: 'bell', x: 31, y: 18, boxes: ['c'] },
    { type: 'bell', x: 9, y: 14, boxes: ['c'] },
    { type: 'button', x: 1, y: 12, ch: 'wind' },
    { type: 'fan', x: 16, y: 7, w: 2, h: 10, ch: 'wind' },
    // c: hall and loop
    { type: 'lantern', x: 11, y: 8 },
    { type: 'heart', x: 21, y: 7 },
    { type: 'portal', x: 2, y: 8, x2: 26, y2: 8, x3: 7, y3: 4, ch: 'short', color: '#2438ff' },
    { type: 'portal', x: 33, y: 8, x2: 33, y2: 16, x3: 33, y3: 12, ch: 'loop', color: '#c400d8' },
    { type: 'button', x: 7, y: 8, ch: 'loop' },
    { type: 'portal', x: 21, y: 12, x2: 32, y2: 4, x3: 21, y3: 4, ch: 'far', color: '#00b020' },
    { type: 'button', x: 21, y: 16, ch: 'far' },
    { type: 'button', x: 19, y: 4, ch: 'short' },
    { type: 'portal', x: 17, y: 4, x2: 26, y2: 4, x3: 11, y3: 4, ch: 'home', color: '#ff1f2d' },
    { type: 'button', x: 9, y: 4, ch: 'home' },
  ],
};
