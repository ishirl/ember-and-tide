// Level 26, "Next Door". Six fixed portal pairs. The map is three floors of small chambers; every gate has plates on both sides, and a
// plate only ever helps the other one. All ways run in both directions, so no order of moves can lock anybody in. (Someone standing in a
// gateway keeps the gate up, so two can slip through together: the third plates of b and d are there to let them out again.)
// 1 (bottom left)        one plate, one gate, one portal: open it for each other.
// 2 (bottom + 2nd floor) two gates in a row (b, c). Ishir goes ahead, then comes back underneath through the lava to open b for Lia.
// 3 (3rd floor + top)    now Lia goes ahead, and Ishir has to go back to let her through. She crosses the water to open d for him.
const gate = (x, y, ch) => ({ type: 'platform', x, y, w: 1, h: 2, dx: 0, dy: -2, ch, speed: 6 });
export default {
  id: 26, name: 'Next Door', theme: 'crystal', par: 130,
  hint: 'Portals with the same letter belong together. Plates open gates for your partner.',
  map: [
    '####################################', // 0
    '#.....###.....#...........#........#', // 1
    '#.....###.....#...........#........#', // 2
    '#...........................r......#', // 3
    '#......b............3..4...........#', // 4
    '######WWW#####################GG####', // 5
    '#.....#......#.......#...........###', // 6
    '#.....#......#.......#...........###', // 7
    '#............#.......#........d..###', // 8
    '#............#.......#.............#', // 9
    '###########################........#', // 10
    '#..........#.......#...............#', // 11
    '#..b.......#..r....#.....b.##......#', // 12
    '#..............................#####', // 13
    '#..............................#####', // 14
    '##############GG####################', // 15
    '#.......#..#...........#....###....#', // 16
    '#.......#..#...........#....###....#', // 17
    '#r....b.#..#...........#....###.d..#', // 18
    '#..........#...........#.....r.....#', // 19
    '#....1.2...#...........#...........#', // 20
    '############################LLL#####', // 21
  ],
  links: true,
  entities: [
    // portals first: their order gives the letters A-F
    { type: 'portal', x: 10, y: 20, x2: 12, y2: 20, color: '#ffffff' },
    { type: 'portal', x: 22, y: 20, x2: 1, y2: 14, color: '#2f6bff' },
    { type: 'portal', x: 34, y: 20, x2: 34, y2: 12, color: '#35b84f' },
    { type: 'portal', x: 14, y: 9, x2: 1, y2: 9, color: '#ff3b3b' },
    { type: 'portal', x: 12, y: 9, x2: 34, y2: 4, color: '#9a5518' },
    { type: 'portal', x: 22, y: 9, x2: 20, y2: 9, color: '#d010d0' },
    // room 1
    { type: 'note', x: 1.2, y: 16.1, w: 6.6, text: 'Stand on a plate: its gate opens. Step off: it shuts.' },
    { type: 'button', x: 3, y: 20, ch: 'a' },
    { type: 'button', x: 14, y: 20, ch: 'a' },
    gate(8, 19, 'a'),
    { type: 'note', x: 12.3, y: 16.1, w: 10.4, text: 'Same letter, same portal. It works both ways.' },
    { type: 'lantern', x: 16, y: 20 },
    // room 2
    { type: 'note', x: 1.2, y: 11.1, w: 9.4, text: 'Any one of a gate\'s plates opens it.' },
    { type: 'button', x: 5, y: 14, ch: 'b' },
    { type: 'button', x: 25, y: 20, ch: 'b' },
    { type: 'button', x: 17, y: 14, ch: 'b' }, // way out for two who slipped through together
    gate(11, 13, 'b'),
    { type: 'button', x: 19, y: 20, ch: 'c' },
    { type: 'button', x: 24, y: 14, ch: 'c' },
    gate(19, 13, 'c'),
    { type: 'note', x: 24.2, y: 16.1, w: 3.7, text: 'Only Ishir can cross lava.' },
    { type: 'lantern', x: 27, y: 14 },
    // room 3
    { type: 'heart', x: 17, y: 8 },
    { type: 'button', x: 17, y: 9, ch: 'd' },
    { type: 'button', x: 3, y: 4, ch: 'd' },
    { type: 'button', x: 11, y: 9, ch: 'd' }, // way out, as above
    gate(6, 8, 'd'),
    { type: 'button', x: 24, y: 9, ch: 'e' },
    { type: 'button', x: 17, y: 4, ch: 'e' },
    gate(26, 3, 'e'),
    { type: 'button', x: 4, y: 9, ch: 'f' },
    { type: 'button', x: 9, y: 9, ch: 'f' },
    gate(14, 3, 'f'),
    { type: 'note', x: 1.2, y: 1.1, w: 4.7, text: 'Only Lia can cross water.' },
  ],
};
