// Rollback netcode over the deterministic sim (GGPO style), plus plain local play when room is null.
//
// createSession({L, sim, me, room, startId, fromState?, delay?}) -> session
//   session.tick(bits)            online: call at 60 Hz; returns {advanced, waiting}
//   session.tick(bits0, bits1)    local play (room: null)
//   session.state / prevState     current and previous frame (never mutated afterwards; draw with alpha)
//   session.view()                {state, prev} for drawing: like the above, but the partner's rollback
//                                 corrections are smoothed over a few frames instead of snapping
//   session.takeEvents()          sim events not handed out before (rollbacks never repeat one)
//   session.confirmedStatus       'play' | 'won', from frames where both inputs are known
//   session.waiting / waitingMs   the partner's input has been missing for longer than we may predict
//   session.exportState()         confirmed state as a JSON-safe string. To continue a level with a partner
//                                 who reloaded, BOTH sides build a NEW session from it with a NEW startId:
//                                   const from = session.exportState(); session.destroy();
//                                   session = createSession({..., startId: id, fromState: from});
//                                   room.send({k:'start', level, startId: id, roles, from});   // peer does the same
//   session.stats                 {rtt, rollback, maxRollback, frame, confirmed, ahead, delay, desyncs, stalls,
//                                  held: frames where a guessed death of the partner or a guessed win was held back}

const MAX_PREDICT = 20;
const RING = 128;
const HASH_EVERY = 30;
const DELAY_MIN = 2, DELAY_MAX = 4;
const PROTO = 0xe7;

// ---------- JSON-safe state (keeps -0, undefined, infinities and typed arrays exact) ----------
const TYPED = { Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array };
function enc(v) {
  if (v === undefined) return { $: 'u' };
  if (typeof v === 'number') return Object.is(v, -0) ? { $: '-0' } : Number.isFinite(v) ? v : { $: String(v) };
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(enc);
  if (ArrayBuffer.isView(v)) return { $: v.constructor.name, d: Array.from(v, enc) };
  const o = {};
  for (const k of Object.keys(v)) o[k] = enc(v[k]);
  return o;
}
function dec(v) {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(dec);
  if (typeof v.$ === 'string') return v.$ === 'u' ? undefined : TYPED[v.$] ? TYPED[v.$].from(v.d, dec) : Number(v.$);
  const o = {};
  for (const k of Object.keys(v)) o[k] = dec(v[k]);
  return o;
}
export const packState = (s) => JSON.stringify(enc(s));
export const unpackState = (str) => dec(JSON.parse(str));

function idHash(v) {
  let h = 2166136261;
  for (const c of String(v)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}

// ---------- each event reaches the screen and the speakers once ----------
// Rollbacks change history: an event may move by some frames, appear late, or turn out never to have
// happened. Events already shown are remembered, and one that comes back near its old frame is swallowed.
const WINDOW = { win: Infinity, die: 30, respawn: 30, gem: 30, heart: 30, step: 8, push: 8, jump: 10, land: 10 };
function createEventFilter() {
  let shown = [];          // {key, f, at, live}: f = frame in current history, at = frame when shown
  let out = [];
  const key = (e) => {
    if (e.e === 'die' || e.e === 'win' || e.e === 'respawn') return e.e;
    if (e.e === 'gem' || e.e === 'lever') return `${e.e}|${e.x}|${e.y}`; // whoever got there first
    const fixed = e.p === undefined || e.e === 'spring';
    return `${e.e}|${e.p ?? ''}|${e.kind ?? ''}` + (fixed ? `|${Math.round(e.x)}|${Math.round(e.y)}` : '');
  };
  return {
    rewind(f) { for (const s of shown) if (s.f >= f) s.live = false; },
    add(f, events) {
      for (const e of events) {
        const k = key(e), w = WINDOW[e.e] ?? 16;
        let hit = null;
        for (const s of shown) {
          if (s.live || s.key !== k) continue;
          const d = Math.abs(s.at - f);
          if (d <= w && (!hit || d < Math.abs(hit.at - f))) hit = s;
        }
        if (hit) { hit.live = true; hit.f = f; } else { shown.push({ key: k, f, at: f, live: true }); out.push(e); }
      }
    },
    trim(before) { if (shown.length > 60) shown = shown.filter((s) => s.f >= before || s.key === 'win'); },
    take() { const o = out; out = []; return o; },
  };
}

export function createSession(opts) {
  return opts.room ? createOnline(opts) : createLocal(opts);
}

function firstState(sim, L, fromState) {
  return fromState ? unpackState(typeof fromState === 'string' ? fromState : JSON.stringify(fromState)) : sim.createState(L);
}

function createLocal({ L, sim, fromState }) {
  let state = firstState(sim, L, fromState), prev = state, events = [];
  const stats = { rtt: null, rollback: 0, maxRollback: 0, frame: 0, confirmed: 0, ahead: 0, delay: 0, desyncs: 0, stalls: 0, held: 0 };
  return {
    tick(a = 0, b = 0) {
      prev = state;
      state = sim.cloneState(state);
      sim.step(L, state, a, b);
      if (state.events.length) events.push(...state.events);
      stats.frame++; stats.confirmed++;
      return { advanced: true, waiting: false };
    },
    get state() { return state; },
    get prevState() { return prev; },
    view() { return { state, prev }; },
    takeEvents() { const o = events; events = []; return o; },
    get confirmedStatus() { return state.status === 'won' ? 'won' : 'play'; },
    waiting: false, waitingMs: 0, stats,
    exportState: () => packState(state),
    destroy() {},
  };
}

function createOnline({ L, sim, me, room, startId, fromState, delay: fixedDelay }) {
  const other = 1 - me, id = idHash(startId);
  const clock = () => performance.now();

  // Frame F means "F steps applied". snaps[F % RING] is the state at F, before input F is used.
  const mine = [], theirs = [];         // inputs by frame; theirs is gap-free and final
  const guessed = [];                   // what we assumed for their frame f when we simulated it (-1: redo in any case)
  const snaps = new Array(RING);
  let F = 0, C = 0;                     // current frame; confirmed frame (both inputs known below it)
  let cur = firstState(sim, L, fromState), prev = cur;
  snaps[0] = { f: 0, s: cur };
  let wrongFrom = Infinity;             // earliest frame simulated with a wrong guess
  let floor = 0;                        // state at this frame came from outside: never roll back past it
  let acked = 0;                        // the partner has all of my inputs below this
  let delay = fixedDelay ?? DELAY_MIN, carry = 0;
  let destroyed = false, confirmedStatus = cur.status === 'won' ? 'won' : 'play';
  let waitingSince = 0, lastSent = -1e9;
  let myEdge = 0, theirEdge = 0, theirDelay = DELAY_MIN, sincePace = 0, lag = null, sinceDelay = 0;
  const myHash = new Map(), theirHash = new Map();
  let lastHash = { f: 0, h: 0 }, epoch = 0, lastSyncAt = -1e9, nextHash = HASH_EVERY;
  const filter = createEventFilter();
  const offset = { x: 0, y: 0 };
  const stats = { rtt: null, rollback: 0, maxRollback: 0, frame: 0, confirmed: 0, ahead: 0, delay, desyncs: 0, stalls: 0, held: 0 };

  const guess = () => (theirs.length ? theirs[theirs.length - 1] : 0);

  function stepOnce() {
    const s = sim.cloneState(cur);
    const mineIn = mine[F];
    const known = F < theirs.length;
    const theirIn = known ? theirs[F] : guess();
    guessed[F] = theirIn;
    if (me === 0) sim.step(L, s, mineIn, theirIn); else sim.step(L, s, theirIn, mineIn);
    if (!known && cur.status === 'play' && s.status !== 'play') holdBack(s);
    filter.add(F, s.events);
    prev = cur; cur = s; F++;
    snaps[F % RING] = { f: F, s };
  }

  // A guess may not end the round: just before the partner jumps a pool we would guess that they walk into
  // it. Their death, and a win (it needs both), wait for their real input. Our own death shows at once.
  // The frame is marked, so it is simulated again when that input arrives even if the guess was right:
  // confirmed frames are always the untouched sim.
  function holdBack(s) {
    if (s.status === 'dead') {
      const die = s.events.find((e) => e.e === 'die');
      if (!die || die.p !== other) return;
      s.deaths = cur.deaths;
      if (s.p[other].dead) s.p[other].dead = false;
    } else if (s.status !== 'won') return;
    s.status = 'play'; s.st = cur.st;
    s.events = s.events.filter((e) => e.e !== 'die' && e.e !== 'win');
    guessed[F] = -1;
    stats.held++;
  }

  function load(f) {
    const sn = snaps[f % RING];
    if (!sn || sn.f !== f) return false;
    F = f; cur = sn.s;
    const before = snaps[(f - 1 + RING) % RING];
    prev = before && before.f === f - 1 ? before.s : cur;
    filter.rewind(f);
    return true;
  }

  function resimulate(from) {
    const target = F, was = cur.p && cur.p[other];
    const ox = was ? was.x : 0, oy = was ? was.y : 0;
    if (!load(from)) return;
    const depth = target - from;
    stats.rollback = depth;
    if (depth > stats.maxRollback) stats.maxRollback = depth;
    while (F < target) stepOnce();
    if (was) {
      const dx = offset.x + ox - cur.p[other].x, dy = offset.y + oy - cur.p[other].y;
      if (Math.abs(dx) + Math.abs(dy) < 90) { offset.x = dx; offset.y = dy; } else offset.x = offset.y = 0;
    }
  }

  function confirm() {
    const c = Math.min(F, theirs.length);
    if (c <= C) return;
    C = c;
    while (nextHash <= C) {
      const sn = snaps[nextHash % RING];
      if (sn && sn.f === nextHash) {
        lastHash = { f: nextHash, h: sim.hashState(sn.s) >>> 0 };
        myHash.set(nextHash, lastHash.h);
        if (myHash.size > 40) myHash.delete(myHash.keys().next().value);
        compare(nextHash);
      }
      nextHash += HASH_EVERY;
    }
    const sn = snaps[C % RING];
    if (sn && sn.f === C) confirmedStatus = sn.s.status === 'won' ? 'won' : 'play';
    filter.trim(C - 70);
  }

  function compare(f) {
    const a = myHash.get(f), b = theirHash.get(f);
    if (a === undefined || b === undefined) return;
    theirHash.delete(f);
    if (a === b) return;
    stats.desyncs++;
    console.warn('desync at frame', f);
    // The host's world is the true one: send its confirmed state, the guest replays its inputs on top.
    if (room.isHost && clock() - lastSyncAt > 1500) {
      lastSyncAt = clock();
      epoch = (epoch + 1) & 255;
      theirHash.clear();
      room.send({ k: '_sync', id, f: C, epoch, s: packState(snaps[C % RING].s) });
    }
  }

  function onInternal(o) {
    if (destroyed || !o || o.k !== '_sync' || o.id !== id || room.isHost) return;
    epoch = o.epoch;
    myHash.clear(); theirHash.clear(); lastHash = { f: 0, h: 0 };
    const target = Math.max(F, o.f);
    for (let i = 0; i < RING; i++) if (snaps[i] && snaps[i].f <= o.f) snaps[i] = undefined;
    snaps[o.f % RING] = { f: o.f, s: unpackState(o.s) };
    // Local inputs below o.f are known (the host confirmed them), so the replay is exact.
    load(o.f);
    while (F < target && mine[F] !== undefined) stepOnce();
    wrongFrom = Infinity;
    C = floor = o.f;
    nextHash = Math.floor(o.f / HASH_EVERY) * HASH_EVERY + HASH_EVERY;
    confirm();
  }

  // ---------- packets ----------
  // proto u8 | id u32 | frame u32 | ack u32 | edge i8 | delay u8 | epoch u8 | hashFrame u32 | hash u32 | first u32 | n u8 | inputs
  const HEAD = 29;
  function sendInputs() {
    const n = Math.min(255, mine.length - acked);
    const u = new Uint8Array(HEAD + n), v = new DataView(u.buffer);
    u[0] = PROTO;
    v.setUint32(1, id); v.setUint32(5, F); v.setUint32(9, theirs.length);
    v.setInt8(13, Math.max(-127, Math.min(127, Math.round(myEdge * 4)))); u[14] = delay; u[15] = epoch;
    v.setUint32(16, lastHash.f); v.setUint32(20, lastHash.h); v.setUint32(24, acked); u[28] = n;
    for (let i = 0; i < n; i++) u[HEAD + i] = mine[acked + i];
    lastSent = clock();
    room.sendPacket(u);
  }

  function onPacket(u) {
    if (destroyed || u.length < HEAD || u[0] !== PROTO) return;
    const v = new DataView(u.buffer, u.byteOffset, u.length);
    if (v.getUint32(1) !== id || u.length < HEAD + u[28]) return;
    const frame = v.getUint32(5), ack = v.getUint32(9);
    if (ack > acked && ack <= mine.length) acked = ack;
    const first = v.getUint32(24), n = u[28];
    if (first <= theirs.length) {
      for (let i = theirs.length - first; i < n; i++) {
        const f = first + i, bits = u[HEAD + i];
        theirs[f] = bits;
        if (f < F && guessed[f] !== bits && f < wrongFrom) wrongFrom = f;
      }
    }
    if (frame >= newestFrame) {
      newestFrame = frame;
      // "Edge" = how far ahead we look. Each side sees the link delay in its own; the difference cancels it.
      myEdge += (F - frame - myEdge) * 0.1;
      theirEdge = v.getInt8(13) / 4;
      theirDelay = u[14];
      const l = F - theirs.length + theirDelay;
      lag = lag == null ? l : lag + (l - lag) * 0.03;
    }
    const hf = v.getUint32(16);
    if (hf && u[15] === epoch && !(hf < checkedFrom)) {
      checkedFrom = hf + 1;
      theirHash.set(hf, v.getUint32(20));
      if (theirHash.size > 40) theirHash.delete(theirHash.keys().next().value);
      compare(hf);
    }
  }
  let newestFrame = 0, checkedFrom = 0;

  const off = [room.on('packet', onPacket), room.on('internal', onInternal)];

  // Slow links get more input delay (less visible correction), good links get it back.
  function adaptDelay() {
    if (fixedDelay !== undefined || lag == null || ++sinceDelay < 90) return;
    const want = lag > 12 ? 4 : lag > 8 ? 3 : 2;
    const now = delay === 4 && lag > 10 ? 4 : delay >= 3 && lag > 6 ? Math.max(3, want) : want;
    if (now !== delay) { delay = Math.max(DELAY_MIN, Math.min(DELAY_MAX, delay + Math.sign(now - delay))); sinceDelay = 0; }
  }

  function tick(bits = 0) {
    if (destroyed) return { advanced: false, waiting: false };
    wrongFrom = Math.max(wrongFrom, floor);
    if (wrongFrom < F) resimulate(wrongFrom); else stats.rollback = 0;
    wrongFrom = Infinity;
    confirm();
    adaptDelay();
    stats.rtt = room.rtt == null ? null : Math.round(room.rtt);
    stats.delay = delay;
    offset.x *= 0.82; offset.y *= 0.82;

    const t = clock();
    if (F - theirs.length >= MAX_PREDICT) {
      if (!waitingSince) { waitingSince = t; stats.stalls++; }
      // Keep repeating what the partner lacks, slower and slower: they may be away for a while.
      const idle = t - waitingSince;
      if (t - lastSent > (idle < 1000 ? 50 : idle < 10000 ? 250 : 1000)) sendInputs();
      return { advanced: false, waiting: true };
    }
    waitingSince = 0;

    // Pace: the side that runs ahead skips a frame now and then; one that is far behind plays two.
    const ahead = (myEdge - theirEdge) / 2;
    stats.ahead = Math.round(ahead * 10) / 10;
    sincePace++;
    const every = ahead > 8 ? 3 : ahead > 3 ? 8 : ahead > 1 ? 30 : 0;
    if (every && sincePace >= every) {
      sincePace = 0; myEdge -= 1;
      carry |= bits;
      sendInputs();
      return { advanced: false, waiting: false };
    }

    advance(bits);
    if (ahead < -5 && theirs.length - F > 1 && sincePace >= 2) { sincePace = 0; myEdge += 1; advance(bits); }
    confirm();
    stats.frame = F; stats.confirmed = C;
    sendInputs();
    return { advanced: true, waiting: false };
  }

  function advance(bits) {
    if (mine.length > F + delay) carry |= bits;            // delay just shrank: this frame is already filled
    else {
      const b = bits | carry;
      carry = 0;
      while (mine.length < F + delay) mine.push(mine.length ? mine[mine.length - 1] : 0);
      mine.push(b);
    }
    stepOnce();
  }

  function shift(s) {
    if (!s.p) return s;
    const p = s.p.slice();
    p[other] = { ...p[other], x: p[other].x + offset.x, y: p[other].y + offset.y };
    return { ...s, p };
  }

  return {
    tick,
    get state() { return cur; },
    get prevState() { return prev; },
    view() {
      if (Math.abs(offset.x) + Math.abs(offset.y) < 0.5) return { state: cur, prev };
      return { state: shift(cur), prev: shift(prev) };
    },
    takeEvents: filter.take,
    get confirmedStatus() { return confirmedStatus; },
    get waiting() { return waitingSince > 0; },
    get waitingMs() { return waitingSince ? clock() - waitingSince : 0; },
    stats,
    exportState: () => packState(snaps[C % RING].s),
    destroy() { destroyed = true; for (const f of off) f && f(); },
    // for tests
    _debug: { get confirmed() { return C; }, hashAt: (f) => (snaps[f % RING] && snaps[f % RING].f === f && f <= C ? sim.hashState(snaps[f % RING].s) : null), poke(fn) { fn(cur); }, get inputs() { return { mine, theirs }; } },
  };
}
