// Small level with a bit of everything, used by the net tests only.
const E = '.'.repeat(34);
const rows = [];
for (let y = 0; y < 22; y++) rows.push(y === 0 || y >= 20 ? '#'.repeat(36) : '#' + E + '#');
const put = (y, x, str) => { rows[y] = rows[y].slice(0, x) + str + rows[y].slice(x + str.length); };
put(19, 16, '12'); put(19, 4, '3'); put(19, 31, '4'); put(17, 8, 'r.d.b'); put(17, 22, 'd.r.b.d');
put(20, 10, 'LL'); put(20, 25, 'WW'); put(20, 28, 'G'); put(16, 13, '###'); put(19, 20, '#');
export const level = { id: 99, name: 'net', theme: 'temple', map: rows, entities: [
  { type: 'box', x: 14, y: 19 }, { type: 'button', x: 7, y: 19, ch: 'a' }, { type: 'platform', x: 6, y: 15, w: 3, h: 0.5, dx: 0, dy: 3, ch: 'a' },
  { type: 'platform', x: 18, y: 13, w: 3, h: 0.5, dx: 6, dy: 0, auto: true, wait: 30 }, { type: 'spring', x: 23, y: 19 },
  { type: 'heart', x: 17, y: 17 }, { type: 'lever', x: 21, y: 19, ch: 'b' }, { type: 'crumble', x: 13, y: 14, w: 2 }] };
