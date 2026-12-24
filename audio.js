'use strict';
/* Musik und Geräusche – alles live erzeugt (Web Audio), keine Audiodateien */
(() => {
  let ctx = null, master, musicBus, sfxBus, noiseBuf;
  let musicOn = true, sfxOn = true, unlocked = false;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 0.35 : 0; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.6; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const midi = (n) => 440 * 2 ** ((n - 69) / 12);

  // Ein Ton mit Hüllkurve
  function tone({ type = 'sine', f = 440, f2, t = 0, dur = 0.2, vol = 0.3, att = 0.01, bus = sfxBus, filter, vib }) {
    const now = ctx.currentTime + t;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, now);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + att);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    let last = o;
    if (vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = vib.rate; lg.gain.value = vib.depth;
      l.connect(lg); lg.connect(o.frequency); l.start(now); l.stop(now + dur + 0.05);
    }
    if (filter) {
      const bq = ctx.createBiquadFilter();
      bq.type = filter.type || 'lowpass'; bq.frequency.value = filter.f; bq.Q.value = filter.q || 1;
      last.connect(bq); last = bq;
    }
    last.connect(g); g.connect(bus);
    o.start(now); o.stop(now + dur + 0.05);
  }
  function noise({ t = 0, dur = 0.1, vol = 0.2, f = 2000, q = 1, type = 'bandpass' }) {
    const now = ctx.currentTime + t;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const bq = ctx.createBiquadFilter(); bq.type = type; bq.frequency.value = f; bq.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    s.connect(bq); bq.connect(g); g.connect(sfxBus);
    s.start(now, Math.random() * 0.5); s.stop(now + dur + 0.05);
  }

  /* ---------- Geräusche ---------- */
  const SFX = {
    meow() { // Kater Carlo
      tone({ type: 'sawtooth', f: 520, f2: 880, dur: 0.18, vol: 0.18, filter: { type: 'bandpass', f: 1500, q: 2 } });
      tone({ type: 'sawtooth', f: 880, f2: 480, t: 0.16, dur: 0.35, vol: 0.16, filter: { type: 'bandpass', f: 1300, q: 2 } });
    },
    bleat(high) { // Ziege
      const f = high ? 520 : 400;
      tone({ type: 'sawtooth', f, f2: f * 0.85, dur: 0.6, vol: 0.18, vib: { rate: 22, depth: 45 }, filter: { type: 'bandpass', f: 1100, q: 1.5 } });
    },
    moo() { tone({ type: 'sawtooth', f: 150, f2: 110, dur: 1.1, vol: 0.22, att: 0.15, filter: { f: 600 } }); },
    quack() {
      for (const t of [0, 0.18]) tone({ type: 'square', f: 300, f2: 230, t, dur: 0.12, vol: 0.12, filter: { type: 'bandpass', f: 1000, q: 3 } });
    },
    tweet() { for (let i = 0; i < 3; i++) tone({ type: 'sine', f: 2400 + i * 300, f2: 3600, t: i * 0.09, dur: 0.07, vol: 0.12 }); },
    cluck() { for (let i = 0; i < 4; i++) tone({ type: 'square', f: 600 - i * 30, f2: 420, t: i * 0.11, dur: 0.06, vol: 0.08, filter: { type: 'bandpass', f: 900, q: 4 } }); },
    honk() { tone({ type: 'sawtooth', f: 330, f2: 290, dur: 0.35, vol: 0.14, filter: { type: 'bandpass', f: 800, q: 3 } }); },
    squeak() { tone({ type: 'sine', f: 1800, f2: 2600, dur: 0.12, vol: 0.12 }); tone({ type: 'sine', f: 2000, f2: 2800, t: 0.15, dur: 0.1, vol: 0.1 }); },
    sniff() { for (let i = 0; i < 3; i++) noise({ t: i * 0.12, dur: 0.07, vol: 0.25, f: 3000, q: 2 }); },
    buzz() { tone({ type: 'sawtooth', f: 220, dur: 0.6, vol: 0.08, vib: { rate: 30, depth: 15 }, filter: { f: 900 } }); },
    coo() { tone({ type: 'sine', f: 420, f2: 360, dur: 0.3, vol: 0.18 }); tone({ type: 'sine', f: 440, f2: 380, t: 0.35, dur: 0.3, vol: 0.15 }); },
    crunch() { noise({ dur: 0.08, vol: 0.3, f: 1800, q: 0.8 }); noise({ t: 0.1, dur: 0.06, vol: 0.25, f: 2200, q: 0.8 }); },
    // Spiel
    pop(n = 0) { tone({ type: 'sine', f: 520 * 2 ** (Math.min(n, 8) / 12), f2: 1100 * 2 ** (Math.min(n, 8) / 12), dur: 0.09, vol: 0.14 }); },
    swap() { tone({ type: 'triangle', f: 300, f2: 500, dur: 0.08, vol: 0.06 }); },
    nope() { tone({ type: 'triangle', f: 300, f2: 220, dur: 0.12, vol: 0.08 }); },
    special() { [72, 76, 79, 84].forEach((n, i) => tone({ type: 'triangle', f: midi(n), t: i * 0.06, dur: 0.18, vol: 0.12 })); },
    blast() { noise({ dur: 0.35, vol: 0.35, f: 300, q: 0.5, type: 'lowpass' }); tone({ type: 'sine', f: 140, f2: 50, dur: 0.3, vol: 0.3 }); },
    harvest() { tone({ type: 'triangle', f: 880, f2: 1320, dur: 0.09, vol: 0.1 }); },
    coin() { tone({ type: 'square', f: 1320, dur: 0.06, vol: 0.05 }); tone({ type: 'square', f: 1760, t: 0.06, dur: 0.12, vol: 0.05 }); },
    win() { [72, 76, 79, 84, 79, 84].forEach((n, i) => tone({ type: 'triangle', f: midi(n), t: i * 0.12, dur: i === 5 ? 0.6 : 0.16, vol: 0.16 })); },
    lose() { [67, 64, 60].forEach((n, i) => tone({ type: 'triangle', f: midi(n), t: i * 0.22, dur: 0.3, vol: 0.14 })); },
    sparkle() { [84, 88, 91, 96].forEach((n, i) => tone({ type: 'sine', f: midi(n), t: i * 0.07, dur: 0.25, vol: 0.08 })); },
    click() { tone({ type: 'sine', f: 900, dur: 0.04, vol: 0.06 }); },
  };

  /* ---------- Hintergrundmusik: eigene kleine Gartenmelodie ---------- */
  const _ = null;
  const MELODY = [
    76, _, 79, _, 81, 79, 76, _,   72, _, 76, 74, 72, _, 69, _,
    69, 72, 77, _, 76, _, 72, _,   74, _, 71, _, 67, _, _, _,
    79, _, 76, 79, 84, _, 79, _,   81, 79, 76, _, 72, _, 76, _,
    77, _, 76, 74, 69, _, 74, _,   74, _, 71, _, 72, _, _, _,
  ];
  const CHORDS = [[48, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62],
    [48, 60, 64, 67], [45, 57, 60, 64], [38, 57, 62, 65], [43, 55, 59, 62]];
  let step = 0, nextT = 0, timer = null, tempo = 96;
  function schedule() {
    const eighth = 60 / tempo / 2;
    while (nextT < ctx.currentTime + 0.25) {
      const i = step % MELODY.length, bar = Math.floor(i / 8), ch = CHORDS[bar];
      const t = nextT - ctx.currentTime;
      const m = MELODY[i];
      if (m != null) {
        let len = 1; while (len < 3 && MELODY[(i + len) % MELODY.length] == null) len++;
        tone({ type: 'triangle', f: midi(m), t, dur: eighth * len * 0.95, vol: 0.22, bus: musicBus });
      }
      if (i % 8 === 0 || i % 8 === 4) tone({ type: 'sine', f: midi(ch[0]), t, dur: eighth * 3.5, vol: 0.3, att: 0.02, bus: musicBus });
      tone({ type: 'sine', f: midi(ch[1 + (i % 3)] + 12), t, dur: eighth * 0.9, vol: 0.05, bus: musicBus });
      nextT += eighth; step++;
    }
  }
  function startMusic() {
    if (!ctx || timer) return;
    nextT = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 60);
  }
  function stopMusic() { clearInterval(timer); timer = null; }

  // Auf Touchgeräten gibt der Browser Ton erst beim Loslassen frei (touchend/pointerup/click),
  // deshalb auf allen diesen Ereignissen versuchen.
  function unlock() {
    init();
    if (!ctx) return;
    if (ctx.state !== 'running') {
      const p = ctx.resume();
      if (p && p.then) p.then(started).catch(() => {});
    } else started();
  }
  function started() {
    if (!ctx || ctx.state !== 'running' || unlocked) return;
    unlocked = true;
    // kurzer stiller Ton – nötig für manche iOS-/WebView-Versionen
    const b = ctx.createBuffer(1, 1, 22050), src = ctx.createBufferSource();
    src.buffer = b; src.connect(ctx.destination); src.start(0);
    if (musicOn) startMusic();
  }
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach((e) => window.addEventListener(e, unlock, { capture: true, passive: true }));

  window.Sound = {
    play(name, arg) { if (!ctx || !sfxOn || !SFX[name]) return; try { SFX[name](arg); } catch (e) { /* egal */ } },
    setMusic(on) {
      musicOn = on;
      if (!ctx) return;
      musicBus.gain.setTargetAtTime(on ? 0.35 : 0, ctx.currentTime, 0.2);
      if (on && unlocked) startMusic();
      if (!on) setTimeout(() => { if (!musicOn) stopMusic(); }, 600);
    },
    setSfx(on) { sfxOn = on; },
    setTempo(bpm) { tempo = bpm; },
    suspend() { if (ctx) ctx.suspend(); },
    resume() { if (ctx && unlocked) ctx.resume(); },
    get state() { return ctx ? ctx.state : 'none'; },
    get musicOn() { return musicOn; }, get sfxOn() { return sfxOn; },
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? Sound.suspend() : Sound.resume()));
})();
