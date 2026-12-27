// Tiny DOM helpers. Strings always become text nodes, so peer-provided text can never turn into markup.
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b);
    else if (k === 'value' || k === 'checked' || k === 'disabled') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
export function add(el, kids) {
  for (const k of kids.flat(9)) if (k != null && k !== false) el.append(k instanceof Node ? k : String(k));
  return el;
}
export const fill = (el, ...kids) => { el.replaceChildren(); return add(el, kids); };
export function text(el, s) { s = String(s); if (el.textContent !== s) el.textContent = s; }
export function toggle(el, name, on) { on = !!on; if (el.classList.contains(name) !== on) el.classList.toggle(name, on); }

const P = (d, extra = '') => `<path d="${d}" ${extra}/>`;
const line = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
  gem: P('M12 3 20 11 12 21 4 11Z', 'fill="currentColor"') + P('M4 11H20M12 3 9 11 12 21 15 11Z', 'fill="none" stroke="#0004" stroke-width="1"'),
  heart: P('M12 20.5C5 15.5 2.8 12 2.8 8.6A4.7 4.7 0 0 1 12 6.9a4.7 4.7 0 0 1 9.2 1.7c0 3.4-2.2 6.9-9.2 11.9Z', 'fill="currentColor"'),
  star: P('M12 2.6 14.9 8.9 21.7 9.7 16.6 14.3 18 21.1 12 17.7 6 21.1 7.4 14.3 2.3 9.7 9.1 8.9Z', 'fill="currentColor"'),
  pause: P('M8 5V19M16 5V19', line.replace('2.4', '3.4')),
  play: P('M7 4.5 20 12 7 19.5Z', 'fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"'),
  restart: P('M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.8 3.2V8H15', line),
  smile: P('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM8 14.2c1 1.7 2.4 2.5 4 2.5s3-.8 4-2.5M9 9.2v.6M15 9.2v.6', line),
  skull: P('M12 3c-5 0-8 3.3-8 7.5 0 2.7 1.3 4.7 3.2 5.8V20h9.6v-3.7c1.9-1.1 3.2-3.1 3.2-5.8C20 6.3 17 3 12 3Z', 'fill="currentColor"') + '<circle cx="9" cy="11" r="1.9" fill="#0009"/><circle cx="15" cy="11" r="1.9" fill="#0009"/>',
  left: P('M15 4.5 7 12 15 19.5', line.replace('2.4', '3.6')),
  right: P('M9 4.5 17 12 9 19.5', line.replace('2.4', '3.6')),
  up: P('M4.5 15 12 7 19.5 15', line.replace('2.4', '3.6')),
  lock: P('M6 11H18V20H6ZM8.5 11V8a3.5 3.5 0 0 1 7 0v3', line),
  swap: P('M4 8.5H19M15.5 5 19 8.5 15.5 12M20 15.5H5M8.5 12 5 15.5 8.5 19', line),
  link: P('M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1', line),
  sound: P('M4 9.5V14.5H7.5L12 18.5V5.5L7.5 9.5Z', 'fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"') + P('M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.7 7.7 0 0 1 0 11', line),
  mute: P('M4 9.5V14.5H7.5L12 18.5V5.5L7.5 9.5Z', 'fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"') + P('M16 9.5 21 14.5M21 9.5 16 14.5', line),
  gear: P('M4 7H13M18 7H20M4 17H6M11 17H20', line) + '<circle cx="15.5" cy="7" r="2.4" ' + line + '/><circle cx="8.5" cy="17" r="2.4" ' + line + '/>',
  help: P('M8.5 9a3.5 3.5 0 1 1 5.3 3c-1.3.8-1.8 1.4-1.8 2.7M12 18.7v.1', line),
  map: P('M4 6 9.5 4 14.5 6 20 4V18L14.5 20 9.5 18 4 20ZM9.5 4V18M14.5 6V20', line),
  full: P('M4 9V4H9M15 4h5v5M20 15v5h-5M9 20H4v-5', line),
  back: P('M19 12H5M11 5.5 4.5 12 11 18.5', line),
  check: P('M4.5 12.5 10 18 19.5 6.5', line.replace('2.4', '3')),
  cross: P('M6 6 18 18M18 6 6 18', line.replace('2.4', '3')),
};
export function icon(name, cls = '') {
  const s = document.createElement('span');
  s.className = 'ic ' + cls; s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[name]}</svg>`; // static strings only
  return s;
}
export function fmtTime(frames) {
  const sec = Math.max(0, frames / 60), m = Math.floor(sec / 60), r = Math.floor(sec % 60);
  return m + ':' + String(r).padStart(2, '0');
}
