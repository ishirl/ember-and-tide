// The wordmark is drawn as rounded strokes so it looks the same on every device without a font file.
const NS = 'http://www.w3.org/2000/svg';
const E = (x) => `M${x} 62H${x + 44}A22 22 0 1 0 ${x + 38} 77`;
const EMBER = [
  E(10),
  'M74 84V40M74 58A14.5 14.5 0 0 1 103 58V84M103 58A14.5 14.5 0 0 1 132 58V84',
  'M154 14V62M154 62A22 22 0 1 1 198 62A22 22 0 1 1 154 62',
  E(217),
  'M283 84V40M283 62C283 48 292 40 304 41',
];
const TIDE = [
  'M452 20V68C452 79 459 84 470 83M438 42H469',
  'M492 42L492.5 84',
  'M556 14V62M556 62A22 22 0 1 1 512 62A22 22 0 1 1 556 62',
  E(576),
];
export function logo() {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 -4 632 102'); s.setAttribute('class', 'logo'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Ember & Tide');
  s.innerHTML = `<defs>
    <linearGradient id="lgw" x1="0" y1="8" x2="0" y2="90" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe2a1"/><stop offset=".55" stop-color="#ff9a45"/><stop offset="1" stop-color="#f0542f"/></linearGradient>
    <linearGradient id="lgc" x1="0" y1="8" x2="0" y2="90" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#d9f8ff"/><stop offset=".55" stop-color="#5fcdea"/><stop offset="1" stop-color="#2b86d1"/></linearGradient></defs>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <g class="lo-shadow" stroke="#0b0710" stroke-width="21" transform="translate(0 5)">${[...EMBER, ...TIDE].map((d) => `<path d="${d}"/>`).join('')}</g>
      <g stroke="url(#lgw)" stroke-width="12.5">${EMBER.map((d) => `<path d="${d}"/>`).join('')}</g>
      <g stroke="url(#lgc)" stroke-width="12.5">${TIDE.map((d) => `<path d="${d}"/>`).join('')}</g>
    </g>
    <path d="M492 8c6 8 9 12 9 16.5a9 9 0 0 1-18 0C483 20 486 16 492 8Z" fill="url(#lgc)"/>
    <g transform="translate(345 26)"><path d="M27 52C9 38 1 29 1 17A14 14 0 0 1 27 10Z" fill="url(#lgw)"/><path d="M27 52C45 38 53 29 53 17A14 14 0 0 0 27 10Z" fill="url(#lgc)"/></g>`;
  return s;
}
