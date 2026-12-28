// Everything here is synthesised at runtime: an original looping tune per theme and all sound effects.

const SCALES = {
  dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
  ionian: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], penta: [0, 2, 4, 7, 9, 12, 14],
};
// Motifs are eight eighth-notes, written as scale steps above the bar's chord root ('-' holds, '.' rests).
const THEMES = {
  menu: { root: 57, scale: 'ionian', bpm: 84, lead: 'triangle', arp: 'sine', beat: 0, chords: [0, 5, 3, 4, 0, 5, 3, 0], motifs: ['2-4-5-4-', '4---2-..', '2-1-0-2-', '4-----..'] },
  temple: { root: 50, scale: 'dorian', bpm: 100, lead: 'square', arp: 'triangle', beat: 1, chords: [0, 0, 3, 0, 6, 3, 4, 0], motifs: ['0-2-4-2.', '3-2-0-..', '4-2-1-2-', '0---..42'] },
  ice: { root: 59, scale: 'aeolian', bpm: 88, lead: 'sine', arp: 'sine', beat: 0, chords: [0, 5, 2, 6, 0, 3, 5, 4], motifs: ['4---7-6-', '4---..2.', '2-4-6-4-', '4-----..'] },
  light: { root: 55, scale: 'lydian', bpm: 104, lead: 'triangle', arp: 'triangle', beat: 1, chords: [0, 1, 0, 4, 5, 1, 4, 0], motifs: ['4-.24-7-', '6-4-2-..', '0-2-4.6.', '7-----..'] },
  wind: { root: 52, scale: 'mixo', bpm: 116, lead: 'triangle', arp: 'square', beat: 2, chords: [0, 6, 3, 0, 0, 6, 4, 0], motifs: ['4.424-5-', '4-2-0-..', '2.202-4-', '7-5-4-..'] },
  crystal: { root: 54, scale: 'aeolian', bpm: 94, lead: 'sine', arp: 'triangle', beat: 1, chords: [0, 2, 5, 4, 0, 6, 5, 0], motifs: ['7-4-2-4-', '6---4-..', '2-4-7-9-', '7-----..'] },
  jungle: { root: 48, scale: 'penta', bpm: 112, lead: 'square', arp: 'triangle', beat: 2, chords: [0, 0, 3, 3, 4, 3, 0, 0], motifs: ['0.2.4-2.', '3-..2.0.', '4.4.2-3.', '0---..2.'] },
};
const step = (scale, d) => scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** The instruments, bound to one (possibly offline) audio context. */
function makeKit(ctx) {
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 5;
  comp.connect(ctx.destination);
  const master = ctx.createGain(), music = ctx.createGain(), sfx = ctx.createGain();
  master.connect(comp); music.connect(master); sfx.connect(master);
  const echo = ctx.createDelay(1), back = ctx.createGain(), wet = ctx.createGain();
  echo.delayTime.value = 0.32; back.gain.value = 0.32; wet.gain.value = 0.3;
  echo.connect(back); back.connect(echo); echo.connect(wet); wet.connect(music);
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  function env(t, a, len, vol, out) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(len, a + 0.02));
    g.connect(out);
    return g;
  }
  function tone({ t, f, f2, len = 0.2, type = 'sine', vol = 0.2, a = 0.006, cut, out = sfx, send = 0 }) {
    const o = ctx.createOscillator(), g = env(t, a, len, vol, out);
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    if (cut) { const lp = ctx.createBiquadFilter(); lp.frequency.value = cut; o.connect(lp); lp.connect(g); } else o.connect(g);
    if (send) { const s = ctx.createGain(); s.gain.value = send; g.connect(s); s.connect(echo); }
    o.start(t); o.stop(t + len + 0.05);
  }
  function noise({ t, len = 0.2, vol = 0.2, f = 1200, f2, q = 0.8, type = 'bandpass', a = 0.004, out = sfx }) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = env(t, a, len, vol, out);
    s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f, t);
    if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + len);
    s.connect(b); b.connect(g); s.start(t, Math.random() * 0.8); s.stop(t + len + 0.05);
  }

  /** schedules eighth-note number n of a theme at time t */
  function musicStep(th, n, t) {
    const S = SCALES[th.scale], beat = 30 / th.bpm, e = n % 8, bar = Math.floor(n / 8) % 16;
    const chord = th.chords[bar % 8];
    const note = (d, oct = 0) => hz(th.root + step(S, chord + d) + oct * 12);
    // bass
    if (e === 0 || e === 5) tone({ t, f: note(0, -1), len: beat * (e ? 1.8 : 3.4), type: 'triangle', vol: 0.2, cut: 500, out: music });
    // rolling arpeggio, sixteenth offset alternates to keep it breathing
    const arp = [0, 2, 4, 7, 4, 2, 6, 4][e];
    tone({ t, f: note(arp, 1), len: beat * 1.5, type: th.arp, vol: th.arp === 'square' ? 0.018 : 0.045, cut: 2200, out: music, send: 0.5 });
    // pad on every bar
    if (e === 0) for (const d of [0, 2, 4]) tone({ t, f: note(d), len: beat * 8.5, a: beat * 2, type: 'sine', vol: 0.032, out: music });
    // the lead rests for four bars of every sixteen
    if (bar < 12) {
      const m = th.motifs[bar % 4], c = m[e];
      if (c !== '.' && c !== '-') {
        let hold = 1; while (e + hold < 8 && m[e + hold] === '-') hold++;
        tone({ t, f: note(+c, 1), len: beat * hold * 1.25, a: 0.015, type: th.lead, vol: th.lead === 'square' ? 0.03 : 0.075, cut: 1900, out: music, send: 0.7 });
      }
    }
    if (th.beat) {
      if (e === 0 || (th.beat > 1 && e === 3)) tone({ t, f: 110, f2: 42, len: 0.16, vol: 0.17, out: music });
      if (e % 2) noise({ t, len: 0.045, vol: 0.022, f: 6500, type: 'highpass', out: music });
      if (e === 4) noise({ t, len: 0.09, vol: 0.05, f: 1900, q: 1.4, out: music });
    }
    return beat;
  }

  const PLAY = {
    jump: (t, p) => tone({ t, f: p ? 340 : 270, f2: p ? 720 : 560, len: 0.16, type: 'triangle', vol: 0.17 }),
    land: (t) => { noise({ t, len: 0.07, vol: 0.09, f: 420 }); tone({ t, f: 120, f2: 70, len: 0.07, vol: 0.1 }); },
    step: (t, p) => noise({ t, len: 0.035, vol: 0.12, f: p ? 1500 : 900 }),
    gem: (t, p, kind) => {
      const b = kind === 'r' ? 660 : kind === 'b' ? 784 : 880;
      [1, 1.25, 1.5].forEach((r, i) => tone({ t: t + i * 0.055, f: b * r, len: 0.28, type: 'triangle', vol: 0.11 }));
    },
    heart: (t) => [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ t: t + i * 0.09, f, len: 0.7, vol: 0.12, a: 0.02 })),
    button: (t) => { tone({ t, f: 190, f2: 130, len: 0.09, type: 'square', vol: 0.07, cut: 1200 }); tone({ t: t + 0.05, f: 520, len: 0.12, vol: 0.07 }); },
    buttonOff: (t) => tone({ t, f: 420, f2: 260, len: 0.1, vol: 0.06 }),
    lever: (t) => { noise({ t, len: 0.05, vol: 0.14, f: 900 }); tone({ t: t + 0.05, f: 230, f2: 330, len: 0.1, type: 'square', vol: 0.06, cut: 1500 }); },
    die: (t, p) => {
      if (p) { noise({ t, len: 0.55, vol: 0.2, f: 2600, f2: 500 }); tone({ t, f: 520, f2: 130, len: 0.45, type: 'triangle', vol: 0.12 }); }
      else { noise({ t, len: 0.6, vol: 0.2, f: 5200, f2: 1300, type: 'highpass' }); tone({ t, f: 300, f2: 75, len: 0.4, type: 'triangle', vol: 0.14 }); }
    },
    respawn: (t) => [392, 523].forEach((f, i) => tone({ t: t + i * 0.08, f, len: 0.2, type: 'triangle', vol: 0.09 })),
    win: (t) => [[523, 0], [659, 0.13], [784, 0.26], [1047, 0.42], [784, 0.42], [659, 0.42]].forEach(([f, d]) => tone({ t: t + d, f, len: d > 0.4 ? 1.2 : 0.3, type: 'triangle', vol: 0.12 })),
    portal: (t) => { tone({ t, f: 220, f2: 1150, len: 0.24, vol: 0.12 }); tone({ t: t + 0.05, f: 1400, f2: 420, len: 0.26, vol: 0.06 }); },
    spring: (t) => { tone({ t, f: 170, f2: 880, len: 0.24, type: 'triangle', vol: 0.18 }); tone({ t: t + 0.03, f: 255, f2: 1300, len: 0.2, vol: 0.06 }); },
    crumble: (t) => [0, 0.06, 0.13].forEach((d) => noise({ t: t + d, len: 0.12, vol: 0.45, f: 420 - d * 900 })),
    beam: (t) => [988, 1480].forEach((f, i) => tone({ t: t + i * 0.07, f, len: 0.55, vol: 0.06, a: 0.02 })),
    push: (t) => noise({ t, len: 0.15, vol: 0.42, f: 230 }),
    // a match, then a warm chord opening up
    lantern: (t) => { noise({ t, len: 0.22, vol: 0.1, f: 900, f2: 3400, a: 0.05 }); [294, 440, 587, 740].forEach((f, i) => tone({ t: t + 0.1 + i * 0.06, f, len: 1.1 - i * 0.12, type: 'triangle', vol: 0.09, a: 0.03 })); },
    // inharmonic partials, like struck bronze
    bell: (t) => [[1, 0.13, 1.5], [2.02, 0.07, 1.1], [2.76, 0.055, 0.8], [5.4, 0.025, 0.35]].forEach(([r, vol, len]) => tone({ t, f: 466 * r, len, vol, a: 0.002 })),
    freeze: (t) => { noise({ t, len: 0.4, vol: 0.055, f: 3200, f2: 8000, type: 'highpass', a: 0.04 }); [1568, 1976, 2349, 3136].forEach((f, i) => tone({ t: t + i * 0.045, f, len: 0.32, vol: 0.045 })); },
    thaw: (t) => [[620, 0], [480, 0.11], [760, 0.2], [400, 0.3]].forEach(([f, d]) => tone({ t: t + d, f, f2: f * 1.7, len: 0.1, vol: 0.1 })),
    codeOk: (t) => { tone({ t, f: 587, len: 0.12, type: 'triangle', vol: 0.12 }); tone({ t: t + 0.07, f: 880, len: 0.3, type: 'triangle', vol: 0.11 }); },
    codeBad: (t) => [233, 196].forEach((f, i) => tone({ t: t + i * 0.13, f, len: 0.2, type: 'square', vol: 0.07, cut: 900 })),
    codeDone: (t) => { noise({ t, len: 0.08, vol: 0.2, f: 500 }); [587, 740, 880, 1175, 1480].forEach((f, i) => tone({ t: t + 0.06 + i * 0.07, f, len: 0.6, type: 'triangle', vol: 0.1 })); },
    click: (t) => tone({ t, f: 540, f2: 700, len: 0.07, type: 'triangle', vol: 0.1 }),
    emote: (t) => [700, 930].forEach((f, i) => tone({ t: t + i * 0.07, f, len: 0.12, vol: 0.1 })),
    join: (t) => [392, 494, 587, 784].forEach((f, i) => tone({ t: t + i * 0.1, f, len: 0.5, type: 'triangle', vol: 0.1 })),
    drop: (t) => [494, 370].forEach((f, i) => tone({ t: t + i * 0.13, f, len: 0.3, vol: 0.08 })),
    star: (t, n) => tone({ t, f: 660 * [1, 1.25, 1.5, 2][n] || 660, len: 0.5, type: 'triangle', vol: 0.12 }),
  };
  return { ctx, master, music, sfx, musicStep, PLAY };
}

const GAP = { step: 0.13, push: 0.16, land: 0.05, beam: 0.15, crumble: 0.1, gem: 0.03, button: 0.05, buttonOff: 0.05, freeze: 0.2, thaw: 0.2, bell: 0.2, codeBad: 0.2 };

export function createAudio(settings) {
  let kit = null, theme = 'menu', n = 0, next = 0, ducked = false;
  const lastAt = {};
  function volumes() {
    if (!kit) return;
    const t = kit.ctx.currentTime;
    kit.master.gain.setTargetAtTime(settings.mute ? 0 : 1, t, 0.03);
    kit.music.gain.setTargetAtTime(settings.music ** 1.5 * (ducked ? 0.35 : 1) * 1.4, t, 0.12);
    kit.sfx.gain.setTargetAtTime(settings.sfx ** 1.5 * 1.4, t, 0.03);
  }
  function pump() {
    if (!kit || kit.ctx.state !== 'running' || settings.mute || settings.music === 0) { next = 0; return; }
    const now = kit.ctx.currentTime;
    if (next < now) next = now + 0.08;
    while (next < now + 0.25) next += kit.musicStep(THEMES[theme], n++, next);
  }
  function unlock() { // must run inside a user gesture
    if (!kit) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { kit = makeKit(new AC()); } catch { return; }
      kit.music.gain.value = 0; volumes();
      setInterval(pump, 60);
    }
    if (kit.ctx.state !== 'running' && !document.hidden) kit.ctx.resume().catch(() => {});
  }
  for (const t of ['pointerdown', 'pointerup', 'keydown']) addEventListener(t, unlock, true);
  document.addEventListener('visibilitychange', () => {
    if (kit) (document.hidden ? kit.ctx.suspend() : kit.ctx.resume()).catch(() => {});
  });
  function play(name, p, kind) {
    if (!kit || kit.ctx.state !== 'running' || settings.mute || !kit.PLAY[name]) return;
    const t = kit.ctx.currentTime;
    if (t - (lastAt[name] ?? -9) < (GAP[name] || 0)) return;
    lastAt[name] = t;
    kit.PLAY[name](t + 0.002, p, kind);
  }
  return {
    unlock, play, volumes,
    setTheme(name) { if (!THEMES[name]) name = 'temple'; if (name !== theme) { theme = name; n = 0; } },
    duck(on) { if (on !== ducked) { ducked = on; volumes(); } },
    events(list) { for (const ev of list) play(ev.e, ev.p, ev.kind); },
    get state() { return kit ? kit.ctx.state : 'locked'; },
  };
}

/** Renders a theme or a sound offline; used by tests to check levels. */
export async function renderOffline(what, seconds = 8) {
  const kit = makeKit(new OfflineAudioContext(1, 44100 * seconds, 44100));
  if (THEMES[what]) { kit.music.gain.value = 1; for (let t = 0.05, i = 0; t < seconds - 1;) t += kit.musicStep(THEMES[what], i++, t); }
  else kit.PLAY[what](0.05, 0, 'd');
  const d = (await kit.ctx.startRendering()).getChannelData(0);
  let peak = 0, sum = 0;
  for (const v of d) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
  return { peak, rms: Math.sqrt(sum / d.length) };
}
export const SOUND_NAMES = Object.keys(THEMES);
