// Colour themes. Rule for every theme: back wall luminance << stone < walkable cap.
export const THEMES = {
  temple: {
    wallTop: '#33261a', wallBot: '#1b130e', wallLine: '#0e0906', wallHi: '#5a4630', pillar: '#4a3826',
    stone: '#a8875a', stoneAlt: '#9a7a50', stoneHi: '#d9bd86', stoneLo: '#5b4329', joint: '#4a3520',
    cap: '#ecd49a', capHi: '#fff3cf', under: '#7fa552', underLo: '#4f7434',
    accent: '#ffb545', lamp: 'torch', lampColor: '#ff9a3c', deco: 'moss', glyph: 'spiral', ambient: 'dust', bar: '#0c0806',
  },
  ice: {
    wallTop: '#1a3350', wallBot: '#0c1a2e', wallLine: '#071120', wallHi: '#3f6b94', pillar: '#284a6c',
    stone: '#7396b5', stoneAlt: '#6788a8', stoneHi: '#b9dcf2', stoneLo: '#34516f', joint: '#2c4764',
    cap: '#eef9ff', capHi: '#ffffff', under: '#d3ecfa', underLo: '#8fbbd8',
    accent: '#9fe8ff', lamp: 'crystal', lampColor: '#7fdcff', deco: 'icicle', glyph: 'flake', ambient: 'snow', bar: '#060d18',
  },
  light: {
    wallTop: '#3a3057', wallBot: '#1c1630', wallLine: '#120d22', wallHi: '#6c5c92', pillar: '#4d4170',
    stone: '#b9a688', stoneAlt: '#ab987b', stoneHi: '#efe0be', stoneLo: '#6a5a4c', joint: '#5a4c44',
    cap: '#fff0c2', capHi: '#ffffff', under: '#e0a93c', underLo: '#a87420',
    accent: '#ffe07a', lamp: 'sun', lampColor: '#ffe08a', deco: 'gold', glyph: 'sun', ambient: 'motes', bar: '#0d0918',
  },
  wind: {
    wallTop: '#21414a', wallBot: '#10232b', wallLine: '#08151b', wallHi: '#4c7a80', pillar: '#2f555d',
    stone: '#8fa39c', stoneAlt: '#82968f', stoneHi: '#cfdfd4', stoneLo: '#465a58', joint: '#3c4f4e',
    cap: '#e6f0d2', capHi: '#ffffff', under: '#b9cf7c', underLo: '#7f9a4e',
    accent: '#d8f7e4', lamp: 'lantern', lampColor: '#ffd58a', deco: 'grass', glyph: 'swirl', ambient: 'leaves', bar: '#071015',
  },
  crystal: {
    wallTop: '#2f1f52', wallBot: '#160d2a', wallLine: '#0d071b', wallHi: '#63479a', pillar: '#43306f',
    stone: '#8672ab', stoneAlt: '#7a669e', stoneHi: '#cdb8f2', stoneLo: '#42325f', joint: '#392a55',
    cap: '#e9d9ff', capHi: '#ffffff', under: '#c39bff', underLo: '#8a5fd0',
    accent: '#ff9df0', lamp: 'crystal', lampColor: '#e08bff', deco: 'crystal', glyph: 'gem', ambient: 'sparkle', bar: '#0a0514',
  },
  jungle: {
    wallTop: '#1c3a2c', wallBot: '#0d1f18', wallLine: '#07130e', wallHi: '#3f6a4c', pillar: '#2c4d39',
    stone: '#918a74', stoneAlt: '#847d68', stoneHi: '#c9c3a4', stoneLo: '#4a4637', joint: '#3d3a2c',
    cap: '#b8dc6a', capHi: '#ecffb0', under: '#6fae3c', underLo: '#3f7a2a',
    accent: '#ffd96b', lamp: 'mushroom', lampColor: '#8dffd0', deco: 'vine', glyph: 'leaf', ambient: 'firefly', bar: '#050e0a',
  },
};
export const getTheme = (n) => THEMES[n] || THEMES.temple;

// Channel identity = colour + symbol (util.js symbol()), never colour alone. 16 unique pairs, most distinct first.
export const CH_COLORS = ['#ffd02e', '#a678ff', '#2fe0c0', '#ff5fb4', '#ff8a2a', '#b6f03a', '#6cbcff', '#ffffff',
  '#ff5a52', '#35b84f', '#4a6dff', '#b98252', '#ffc4dc', '#c23fd0', '#a39a2c', '#93a3b5'];
// Portals choose from these, staying as far as possible from the channel colours used in the level.
export const PORTAL_COLORS = ['#c08bff', '#4fe3c1', '#ffb44d', '#ff8ad0', '#ff6f6f', '#4a6dff', '#35b84f', '#b98252', '#d8ffe0', '#c23fd0', '#93a3b5', '#ffffff', '#ffe9a8', '#7a5cff', '#00c8ff', '#a39a2c'];
