// Level 2: buttons, levers and lifts. The lead passes back and forth: gate A and lift B on the ground floor,
// split routes (fire above, water below) with gate C / gate D / lift E, then a lever lift G to the doors.
export default {
  id: 2, name: 'Hold the Door', par: 105, theme: 'temple',
  hint: 'Ishir holds a button, Lia walks through, then swap. Levers stay where you push them.',
  map: [
    //         1111111111222222222233333
    //1234567890123456789012345678901234
    '####################################', // 0
    '#..............................#####', // 1
    '#..............................#####', // 2
    '#..............................#####', // 3
    '#.3..4..b..r.../############...#####', // 4
    '#######WW##LL###...................#', // 5
    '#.................d................#', // 6
    '#..................................#', // 7
    '#.d................../##############', // 8
    '####....##########GG##.............#', // 9
    '#...........#########..............#', // 10
    '#....##.........................r..#', // 11
    '#.../##\\...........r../###....######', // 12
    '#...#############LLLL##............#', // 13
    '#.....b.......#######......##......#', // 14
    '#........................./##\\.....#', // 15
    '#..................b.../########...#', // 16
    '#################WWWW###...........#', // 17
    '#..........###.....................#', // 18
    '#..................................#', // 19
    '#.1.2......................r.b.....#', // 20
    '##########################LL#WW#####', // 21
  ],
  entities: [
    // ground floor: gate A has a button on each side
    { type: 'button', x: 8, y: 20, ch: 'a' }, { type: 'button', x: 16, y: 20, ch: 'a' },
    { type: 'platform', x: 12, y: 19, w: 1, h: 2, dx: 0, dy: -2, ch: 'a' },
    // lift B waits upstairs and comes down while a button is held (one downstairs, one upstairs)
    { type: 'button', x: 20, y: 20, ch: 'b' }, { type: 'button', x: 30, y: 15, ch: 'b' },
    { type: 'platform', x: 32, y: 16, w: 3, h: 0.5, dx: 0, dy: 5, ch: 'b', speed: 2.5 },
    // split: fire's button opens water's gate, water's lever opens fire's gate
    { type: 'button', x: 15, y: 12, ch: 'c' },
    { type: 'platform', x: 14, y: 15, w: 1, h: 2, dx: 0, dy: -2, ch: 'c' },
    { type: 'lever', x: 10, y: 16, ch: 'd', on: true },
    { type: 'platform', x: 12, y: 11, w: 1, h: 2, dx: 0, dy: -2, ch: 'd', invert: true },
    // fire calls lift E down for water
    { type: 'button', x: 9, y: 12, ch: 'e' },
    { type: 'platform', x: 1, y: 13, w: 3, h: 0.5, dx: 0, dy: 4, ch: 'e' },
    { type: 'heart', x: 10, y: 7 },
    // lift G: the lever sends the first one up, the button upstairs fetches the second
    { type: 'lever', x: 33, y: 7, ch: 'g' }, { type: 'button', x: 24, y: 3, ch: 'g' },
    { type: 'platform', x: 28, y: 8, w: 3, h: 0.5, dx: 0, dy: -4, ch: 'g', speed: 3 },
  ],
};
