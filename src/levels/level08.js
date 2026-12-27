// Clockwork. Everything runs on a timer: buttons with `hold` keep ticking after you step off.
// The climb is a ladder of favours: p (fire) -> q (water) -> r (fire) -> t (water) -> heart -> the crossed door buttons v and w.
// Fire can only ever be in the start area, on the left side or in the middle of floor 4, water only in the start area, on the right side or
// in the middle; with the channels below somebody can always reopen the way, whoever falls back down.
export default {
  id: 8, name: 'Clockwork', theme: 'temple', par: 120,
  hint: 'Buttons keep ticking after you step off. Ishir, Lia: press, then run!',
  map: [
    '####################################',
    '#...#..........................#...#',
    '#.........r..............b.........#',
    '#..................................#',
    '#.3..............................4.#',
    '########GGGGG#>>#..#<<#GGGGG########',
    '#.....................b............#',
    '#.r................................#',
    '#..................................#',
    '#######....LLLLLL####WWWWLLLL###...#',
    '#...........r..#.......b...........#',
    '#..............#...................#',
    '#..............#...................#',
    '#...#######<<###..##WWWWWW#<<<<#####',
    '#.........r.............d..........#',
    '#..................................#',
    '#..................................#',
    '########LLLLLL######.........###...#',
    '#..........d.......................#',
    '#....................r...b.........#',
    '#.1.2..............................#',
    '########<<<<<<#######LL##WW#########',
  ],
  entities: [
    // Floor 1: press, then outrun the clock against the belt.
    { type: 'button', x: 6, y: 20, ch: 'a', hold: 300 },
    { type: 'platform', x: 16, y: 18, w: 1, h: 3, dx: 0, dy: 3, ch: 'a', speed: 4 },
    { type: 'spring', x: 33, y: 20, power: 13 },
    // Floor 2: a raft over the open shaft, then a lift for water and a lava walk for fire.
    { type: 'platform', x: 26, y: 16.78, w: 3, h: 0.25, dx: -6, dy: 0, auto: true, wait: 60, speed: 1.5 },
    { type: 'platform', x: 16, y: 16.5, w: 2, h: 0.5, dx: 0, dy: -3.5, auto: true, wait: 75, speed: 1.5 },
    { type: 'button', x: 5, y: 16, ch: 'p', hold: 480 },
    { type: 'spring', x: 2, y: 16, power: 13 },
    // Floor 3: hatches above both springs. Later buttons open them too.
    { type: 'platform', x: 1, y: 13, w: 3, h: 1, dx: 3, dy: 0, ch: ['q', 'r', 't'], speed: 3 },
    { type: 'spring', x: 33, y: 12, power: 13 },
    { type: 'platform', x: 32, y: 9, w: 3, h: 1, dx: -3, dy: 0, ch: ['p', 'r'], speed: 3 },
    { type: 'button', x: 14, y: 12, ch: 'r', hold: 480 },
    { type: 'crumble', x: 7, y: 11, w: 2 },
    // Floor 4: a causeway that rises out of the lava while r ticks, and the hatch over the crumbling step.
    { type: 'button', x: 30, y: 8, ch: 'q', hold: 480 },
    { type: 'platform', x: 25, y: 9.2, w: 4, h: 0.8, dx: 0, dy: -0.43, ch: 'r', speed: 0.2 },
    { type: 'button', x: 20, y: 8, ch: 't', hold: 240 },
    { type: 'platform', x: 7, y: 9, w: 4, h: 1, dx: -4, dy: 0, ch: 't', speed: 3 },
    { type: 'platform', x: 17, y: 8.5, w: 2, h: 0.5, dx: 0, dy: -3.5, auto: true, wait: 90, speed: 1.5 },
    // Floor 5: jump together for the heart; then each player's button opens the other's gate, and both run over the crumbling stones.
    { type: 'heart', x: 17, y: 2 },
    { type: 'button', x: 13, y: 4, ch: 'v', hold: 480 },
    { type: 'button', x: 22, y: 4, ch: 'w', hold: 480 },
    { type: 'crumble', x: 9, y: 4.5, w: 3 },
    { type: 'crumble', x: 24, y: 4.5, w: 3 },
    { type: 'platform', x: 4, y: 2, w: 1, h: 3, dx: 0, dy: -3, ch: 'w', speed: 4 },
    { type: 'platform', x: 31, y: 2, w: 1, h: 3, dx: 0, dy: -3, ch: 'v', speed: 4 },
  ],
};
