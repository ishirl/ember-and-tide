// Level 19, "What You See". Bottom to top: a) two gaps whose stones only the partner sees, b) a code lock read by both together,
// c) a walkway of which each sees every other stone, then one where the one who stays behind raises the stones and sees them.
const stone = (x, y, see, ch, dy) => ({ type: 'platform', x, y, w: 1, h: 0.5, dx: 0, dy: dy || 0, see, ...(ch ? { ch } : {}) });
const sign = (x, y, sym, see) => ({ type: 'sign', x, y, sym, ...(see ? { see } : {}) });
// one place of the painted code: the partner of whoever sees it gets a question mark there
const slot = (x, sym, see) => [sign(x, 11, sym, see), sign(x, 11, 'question', see === 'fire' ? 'water' : 'fire')];
export default {
  id: 19, name: 'What You See', theme: 'light', par: 115,
  hint: 'Ishir and Lia see different things here. What is missing on your screen may be on the other one: talk!',
  map: [
    '####################################', // 0
    '#..................................#', // 1
    '#..................................#', // 2
    '#....d.............................#', // 3
    '#..............................3.4.#', // 4
    '#..###..........####.........#######', // 5
    '#..###..........####.........#######', // 6
    '#..###...r....b.####.........#######', // 7
    '#..########################WL#######', // 8
    '#..................................#', // 9
    '#......r...................b.......#', // 10
    '#..................................#', // 11
    '#..r...........................b...#', // 12
    '#################..#################', // 13
    '#..................................#', // 14
    '#................dd................#', // 15
    '#..................................#', // 16
    '#.1..............................2.#', // 17
    '#####..........######..........#####', // 18
    '#####..........######..........#####', // 19
    '#####....r.....######.....b....#####', // 20
    '####################################', // 21
  ],
  entities: [
    // Room a: she sees his stones, he sees hers. Under them is a safe floor with a spring back up.
    stone(6.5, 18, 'water'), stone(10, 18, 'water'), stone(12.5, 17.5, 'water'),
    stone(29, 18, 'fire'), stone(26.5, 18, 'fire'), stone(23, 17.5, 'fire'),
    { type: 'spring', x: 5, y: 20, power: 11 },
    { type: 'spring', x: 30, y: 20, power: 11 },
    { type: 'fan', x: 17, y: 11, w: 2, h: 7 },
    // Room b: he reads her symbols, she reads his. Nobody has the fifth: the eye is explained at her end of the room, on his screen only.
    ...slot(13, 'sun', 'fire'), ...slot(15, 'leaf', 'water'), ...slot(17, 'star', 'fire'), ...slot(19, 'key', 'water'),
    sign(21, 11, 'eye'), ...slot(23, 'moon', 'water'),
    sign(30, 10, 'eye'), sign(32, 10, 'sun', 'fire'),
    { type: 'code', x: 18, y: 9, seq: ['sun', 'leaf', 'star', 'key', 'sun', 'moon'], ch: 'open' },
    { type: 'button', x: 5, y: 12, ch: 'leaf', sym: 'leaf' },
    { type: 'button', x: 9, y: 12, ch: 'moon', sym: 'moon' },
    { type: 'button', x: 13, y: 12, ch: 'key', sym: 'key' },
    { type: 'button', x: 23, y: 12, ch: 'star', sym: 'star' },
    { type: 'button', x: 28, y: 12, ch: 'sun', sym: 'sun' },
    { type: 'heart', x: 33, y: 11 },
    { type: 'platform', x: 1, y: 8, w: 2, h: 1, dx: 2, dy: 0, ch: 'open' },
    { type: 'fan', x: 1, y: 3, w: 2, h: 10, ch: 'open' },
    // Room c, first half: every other stone each.
    stone(7.5, 5, 'fire'), stone(11, 4.5, 'water'), stone(13.5, 5, 'fire'),
    { type: 'spring', x: 6, y: 7, power: 11 },
    { type: 'lantern', x: 17, y: 4 },
    // Second half: his plate raises stones for her that only he sees; from the far side she raises others for him.
    { type: 'button', x: 19, y: 4, ch: 'his', who: 'fire' },
    { type: 'button', x: 29, y: 4, ch: 'hers', who: 'water' },
    stone(22, 8, 'fire', 'his', -3), stone(25.5, 8, 'fire', 'his', -3),
    stone(21.5, 8, 'water', 'hers', -3), stone(24, 8, 'water', 'hers', -3), stone(26, 8, 'water', 'hers', -3),
    { type: 'spring', x: 20, y: 7, power: 11 },
  ],
};
