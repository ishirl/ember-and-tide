// Level 29, "Read It to Me". Everybody sees only the code of the partner's lock. Ishir's plates show the sky (sun, moon, star), Lia's do not.
// Bottom to top: a) three plates in a row each, b) a ring of two tunnels and a deck each: a plate in a tunnel can't be hopped over, so the
// way round has to be planned, c) the same with each other's plates: his star lies in her tunnel, her heart in his.
const plate = (x, y, room, sym) => ({ type: 'button', x, y, ch: room + sym, sym });
const code = (x, y, room, seq, ch) => ({ type: 'code', x, y, seq: seq.map((s) => room + s), ch });
const painted = (x, y, seq, see) => seq.map((sym, i) => ({ type: 'sign', x: x + 2 * i, y, sym, see }));
const A = { his: ['sun', 'star', 'moon'], hers: ['wave', 'heart', 'leaf'] };
const B = { his: ['star', 'moon', 'star', 'sun', 'moon'], hers: ['heart', 'leaf', 'wave', 'heart', 'wave'] };
const C = { his: ['sun', 'star', 'moon', 'star'], hers: ['wave', 'heart', 'leaf', 'heart'] };
export default {
  id: 29, name: 'Read It to Me', theme: 'light', par: 90, links: true,
  hint: 'You see the code for your partner\'s lock, and they see yours. Read it out loud, left to right.',
  map: [
    '####################################', // 0
    '#............#........#............#', // 1
    '#............#........#............#', // 2
    '#..................................#', // 3
    '#...........r...3..4...b...........#', // 4
    '#..######..##############..######..#', // 5
    '#..###........................###..#', // 6
    '#..................................#', // 7
    '#..........r............b..........#', // 8
    '##########LLL######..##WWW##########', // 9
    '#..................................#', // 10
    '#...r..d....................d..b...#', // 11
    '#..................................#', // 12
    '#..###..####............>>>>..###..#', // 13
    '#..................................#', // 14
    '#..........r............b..........#', // 15
    '##########LL###..#######WW##########', // 16
    '#............#........#............#', // 17
    '#..................................#', // 18
    '#..................................#', // 19
    '#.1.........r..........b.........2.#', // 20
    '####################################', // 21
  ],
  entities: [
    // Room a: hop over a plate that is not next
    { type: 'note', x: 1.2, y: 17.05, w: 8.9, text: 'Only Ishir sees Lia\'s code. Tell her!' },
    { type: 'note', x: 26.1, y: 17.05, w: 8.9, text: 'Only Lia sees Ishir\'s code. Tell him!' },
    { type: 'note', x: 17.2, y: 17.1, w: 4.7, text: 'A wrong plate empties the lock. The same one twice is fine.' },
    ...painted(3, 18, A.hers, 'fire'), ...painted(28, 18, A.his, 'water'),
    plate(5, 20, 'a', 'sun'), plate(8, 20, 'a', 'moon'), plate(11, 20, 'a', 'star'),
    plate(30, 20, 'a', 'leaf'), plate(27, 20, 'a', 'wave'), plate(24, 20, 'a', 'heart'),
    code(10, 18, 'a', A.his, 'a1'), code(25, 18, 'a', A.hers, 'a2'),
    { type: 'platform', x: 13, y: 18, w: 1, h: 3, dx: 0, dy: 3, ch: 'a1' },
    { type: 'platform', x: 22, y: 18, w: 1, h: 3, dx: 0, dy: 3, ch: 'a2' },
    { type: 'fan', x: 15, y: 15, w: 2, h: 6 },
    // Room b: round and round, but not past the wrong plate
    { type: 'lantern', x: 17, y: 15 },
    { type: 'note', x: 13.6, y: 12.6, w: 8.8, text: 'Tunnels are too low to hop: you press every plate in there.' },
    ...painted(2, 10, B.hers, 'fire'), ...painted(25, 10, B.his, 'water'),
    plate(4, 15, 'b', 'sun'), plate(9, 15, 'b', 'moon'), plate(9, 12, 'b', 'star'),
    plate(31, 15, 'b', 'leaf'), plate(26, 15, 'b', 'wave'), plate(26, 12, 'b', 'heart'),
    { type: 'spring', x: 1, y: 15, power: 11.5 }, { type: 'spring', x: 13, y: 15, power: 11.5 },
    { type: 'spring', x: 34, y: 15, power: 11.5 }, { type: 'spring', x: 22, y: 15, power: 11.5 },
    code(15, 11, 'b', B.his, 'b1'), code(20, 11, 'b', B.hers, 'b2'),
    // one updraught in two halves, so that both locks' badges show on it
    { type: 'fan', x: 19, y: 8, w: 1, h: 8, ch: ['b1', 'b2'], mode: 'and' },
    { type: 'fan', x: 20, y: 8, w: 1, h: 8, ch: ['b2', 'b1'], mode: 'and' },
    // Room c: everybody runs over a plate of the partner's lock on the way up
    { type: 'lantern', x: 17, y: 8 },
    { type: 'note', x: 14.3, y: 1.2, w: 7.5, text: 'One of your plates lies on your partner\'s side.' },
    ...painted(2, 2, C.hers, 'fire'), ...painted(27, 2, C.his, 'water'),
    plate(7, 8, 'c', 'sun'), plate(5, 4, 'c', 'moon'), plate(31, 8, 'c', 'star'),
    plate(28, 8, 'c', 'leaf'), plate(30, 4, 'c', 'wave'), plate(4, 8, 'c', 'heart'),
    { type: 'spring', x: 1, y: 8, power: 12.5 }, { type: 'spring', x: 34, y: 8, power: 12.5 },
    code(11, 2, 'c', C.his, 'c1'), code(24, 2, 'c', C.hers, 'c2'),
    { type: 'platform', x: 13, y: 3, w: 1, h: 2, dx: 0, dy: -2, ch: ['c1', 'c2'], mode: 'and' },
    { type: 'platform', x: 22, y: 3, w: 1, h: 2, dx: 0, dy: -2, ch: ['c1', 'c2'], mode: 'and' },
    { type: 'heart', x: 17, y: 3 },
  ],
};
