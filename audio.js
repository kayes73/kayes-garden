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
    const musicLP = ctx.createBiquadFilter(); musicLP.type = 'lowpass'; musicLP.frequency.value = 950; musicLP.Q.value = 0.5;
    musicLP.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 0.45 : 0; musicBus.connect(musicLP);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.6; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    loadSamples();
  }

  /* ---------- Echte Aufnahmen (sounds.js) ---------- */
  const samples = {};
  function loadSamples() {
    const data = window.SOUND_DATA || {};
    for (const [name, b64] of Object.entries(data)) {
      const bin = atob(b64), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      try {
        const p = ctx.decodeAudioData(buf.buffer, (ab) => { samples[name] = ab; }, () => {});
        if (p && p.catch) p.catch(() => {});
      } catch (e) { /* dann bleibt der synthetische Laut */ }
    }
  }
  function playSample(name, rate = 1, vol = 0.9) {
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = samples[name];
    src.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
    g.gain.value = vol;
    src.connect(g); g.connect(sfxBus);
    src.start();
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

  // Automationskurve: [[Zeit, Wert], ...]
  function curve(param, pts, t0) {
    param.setValueAtTime(pts[0][1], t0 + pts[0][0]);
    for (const [t, v] of pts.slice(1)) param.linearRampToValueAtTime(v, t0 + t);
  }
  // Tierstimme: Stimmband-Quelle (Sägezahn, leicht verstimmt) -> parallele Formantfilter -> Hüllkurve
  function voice({ t = 0, f0, formants, amp, vol = 0.3, vib, trem, breath = 0, type = 'sawtooth', lp = 6000 }) {
    const now = ctx.currentTime + t;
    const dur = amp[amp.length - 1][0];
    const out = ctx.createGain(); out.gain.value = 0;
    curve(out.gain, amp.map(([tt, v]) => [tt, v * vol]), now);
    const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = lp;
    out.connect(low); low.connect(sfxBus);
    const mix = ctx.createGain(); mix.gain.value = 1;
    if (trem) {
      const tg = ctx.createGain(); tg.gain.value = 1 - trem.depth / 2;
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = trem.rate; lg.gain.value = trem.depth / 2;
      l.connect(lg); lg.connect(tg.gain); l.start(now); l.stop(now + dur + 0.1);
      mix.connect(tg); tg.connect(out);
    } else mix.connect(out);
    const src = [];
    for (const det of [0, 7]) {
      const o = ctx.createOscillator(); o.type = type; o.detune.value = det;
      curve(o.frequency, f0, now);
      if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vib.rate; lg.gain.value = vib.depth; l.connect(lg); lg.connect(o.frequency); l.start(now); l.stop(now + dur + 0.1); }
      src.push(o);
    }
    if (breath) {
      const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
      const ng = ctx.createGain(); ng.gain.value = breath; n.connect(ng);
      src.push({ node: ng, start: () => n.start(now), stop: () => n.stop(now + dur + 0.1) });
    }
    for (const [pts, q, g] of formants) {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
      curve(bp.frequency, pts, now);
      const fg = ctx.createGain(); fg.gain.value = g;
      for (const o of src) (o.node || o).connect(bp);
      bp.connect(fg); fg.connect(mix);
    }
    for (const o of src) { if (o.node) { o.start(); o.stop(); } else { o.start(now); o.stop(now + dur + 0.1); } }
  }

  /* ---------- Geräusche ---------- */
  const SFX = {
    meow() { // Kater: "mi-a-au" – Tonhöhe steigt und fällt, Vokal wandert von i über a zu u
      voice({ f0: [[0, 480], [0.18, 720], [0.45, 640], [0.85, 420]],
        formants: [[[[0, 420], [0.3, 950], [0.85, 520]], 5, 1.4], [[[0, 2300], [0.3, 1500], [0.85, 950]], 7, 0.9], [[[0, 3200], [0.85, 2600]], 9, 0.3]],
        amp: [[0, 0], [0.06, 1], [0.6, 0.8], [0.85, 0]], vol: 0.5, vib: { rate: 6, depth: 8 }, breath: 0.15 });
    },
    bleat(high) { // Ziege: zitterndes "mäh-äh-äh"
      const f = high ? 360 : 290;
      voice({ f0: [[0, f * 0.9], [0.1, f], [0.75, f * 0.92]],
        formants: [[[[0, 650], [0.75, 600]], 5, 1.3], [[[0, 1900], [0.75, 1750]], 7, 0.9], [[[0, 2700], [0.75, 2600]], 9, 0.35]],
        amp: [[0, 0], [0.05, 1], [0.6, 0.85], [0.75, 0]], vol: 0.55, trem: { rate: 11, depth: 0.85 }, vib: { rate: 11, depth: f * 0.06 }, breath: 0.2 });
    },
    moo() { // Kuh: tiefes "mmmuuuh" mit Öffnung zum "ah"
      voice({ f0: [[0, 118], [0.4, 140], [1.2, 132], [1.7, 105]],
        formants: [[[[0, 280], [0.5, 620], [1.2, 560], [1.7, 330]], 4, 1.6], [[[0, 750], [0.5, 1100], [1.7, 700]], 5, 0.8]],
        amp: [[0, 0], [0.25, 0.7], [0.6, 1], [1.4, 0.8], [1.7, 0]], vol: 0.7, lp: 1600, breath: 0.1 });
    },
    quack() { // Ente: zwei nasale "quäk"
      for (const t of [0, 0.22]) voice({ t, f0: [[0, 330], [0.16, 250]],
        formants: [[[[0, 950], [0.16, 850]], 8, 1.5], [[[0, 2500], [0.16, 2300]], 10, 0.8]],
        amp: [[0, 0], [0.02, 1], [0.1, 0.8], [0.16, 0]], vol: 0.6, breath: 0.35, trem: { rate: 60, depth: 0.5 } });
    },
    tweet() { // Singvogel: schnelle Triller und Pfeiftöne
      const n = 5 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const base = 3200 + Math.random() * 1200, t = i * 0.075;
        tone({ type: 'sine', f: base, f2: base * (i % 2 ? 0.7 : 1.35), t, dur: 0.055, vol: 0.12, att: 0.005 });
      }
      tone({ type: 'sine', f: 4200, f2: 2600, t: n * 0.075 + 0.05, dur: 0.22, vol: 0.1, vib: { rate: 40, depth: 250 } });
    },
    peep() { for (let i = 0; i < 3; i++) tone({ type: 'sine', f: 3800, f2: 4400, t: i * 0.16, dur: 0.09, vol: 0.09, att: 0.01 }); },
    cluck() { // Huhn: "bok bok bok – bagaak"
      for (let i = 0; i < 3; i++) voice({ t: i * 0.14, f0: [[0, 380], [0.07, 330]],
        formants: [[[[0, 700], [0.07, 600]], 6, 1.4], [[[0, 1700], [0.07, 1500]], 8, 0.8]], amp: [[0, 0], [0.01, 1], [0.07, 0]], vol: 0.5, breath: 0.3 });
      voice({ t: 0.48, f0: [[0, 420], [0.1, 820], [0.35, 700]],
        formants: [[[[0, 650], [0.1, 900], [0.35, 800]], 6, 1.3], [[[0, 1500], [0.35, 1800]], 8, 0.8]], amp: [[0, 0], [0.03, 1], [0.28, 0.8], [0.35, 0]], vol: 0.5, breath: 0.3 });
    },
    honk() { // Flamingo / Gans: nasales Tröten
      for (const t of [0, 0.3]) voice({ t, f0: [[0, 420], [0.22, 380]],
        formants: [[[[0, 800], [0.22, 750]], 7, 1.4], [[[0, 1900], [0.22, 1800]], 9, 0.8]], amp: [[0, 0], [0.03, 1], [0.18, 0.8], [0.22, 0]], vol: 0.5, breath: 0.25 });
    },
    squeak() { // Kaninchen: Klopfen mit dem Hinterlauf
      for (const t of [0, 0.18, 0.36]) { tone({ type: 'sine', f: 90, f2: 50, t, dur: 0.12, vol: 0.45, att: 0.003 }); noise({ t, dur: 0.05, vol: 0.15, f: 400, q: 0.7, type: 'lowpass' }); }
    },
    sniff() { // Igel: Schnüffeln und leises Grunzen
      for (let i = 0; i < 4; i++) noise({ t: i * 0.11, dur: 0.07, vol: 0.3, f: 2400, q: 1.5 });
      voice({ t: 0.5, f0: [[0, 160], [0.15, 130]], formants: [[[[0, 400], [0.15, 350]], 3, 1.2]], amp: [[0, 0], [0.02, 1], [0.15, 0]], vol: 0.4, breath: 0.4, lp: 1200 });
    },
    buzz() { // Biene: brummendes Summen, auf- und abschwellend
      voice({ f0: [[0, 225], [0.5, 240], [1, 220]], formants: [[[[0, 800], [1, 900]], 2, 1], [[[0, 2200], [1, 2400]], 3, 0.5]],
        amp: [[0, 0], [0.2, 0.9], [0.5, 1], [0.8, 0.7], [1, 0]], vol: 0.25, trem: { rate: 7, depth: 0.4 }, vib: { rate: 5, depth: 6 } });
    },
    coo() { // Taube: "gruu-gruu-guuu"
      for (const [t, d] of [[0, 0.28], [0.4, 0.28], [0.8, 0.5]]) voice({ t, type: 'triangle', f0: [[0, 330], [d * 0.4, 380], [d, 300]],
        formants: [[[[0, 400], [d, 380]], 3, 1.6]], amp: [[0, 0], [0.05, 1], [d * 0.8, 0.7], [d, 0]], vol: 0.5, breath: 0.2, lp: 900 });
    },
    crunch() { for (let i = 0; i < 3; i++) noise({ t: i * 0.09, dur: 0.07, vol: 0.3, f: 1200 + Math.random() * 600, q: 0.8 }); },
    // Spiel
    pop(n = 0) { tone({ type: 'sine', f: 260 * 2 ** (Math.min(n, 8) / 12), f2: 520 * 2 ** (Math.min(n, 8) / 12), dur: 0.11, vol: 0.2 }); },
    swap() { tone({ type: 'triangle', f: 160, f2: 260, dur: 0.09, vol: 0.09 }); },
    nope() { tone({ type: 'triangle', f: 170, f2: 120, dur: 0.14, vol: 0.1 }); },
    special() { [60, 64, 67, 72].forEach((n, i) => tone({ type: 'triangle', f: midi(n), t: i * 0.06, dur: 0.18, vol: 0.12 })); },
    blast() { noise({ dur: 0.4, vol: 0.4, f: 220, q: 0.5, type: 'lowpass' }); tone({ type: 'sine', f: 140, f2: 50, dur: 0.3, vol: 0.3 }); },
    harvest() { tone({ type: 'triangle', f: 440, f2: 620, dur: 0.1, vol: 0.14 }); },
    coin() { tone({ type: 'triangle', f: 660, dur: 0.07, vol: 0.12 }); tone({ type: 'triangle', f: 880, t: 0.07, dur: 0.15, vol: 0.12 }); },
    win() { [60, 64, 67, 72, 67, 72].forEach((n, i) => tone({ type: 'triangle', f: midi(n), t: i * 0.12, dur: i === 5 ? 0.6 : 0.16, vol: 0.16 })); },
    lose() { [55, 52, 48].forEach((n, i) => tone({ type: 'triangle', f: midi(n), t: i * 0.22, dur: 0.3, vol: 0.14 })); },
    sparkle() { [72, 76, 79, 84].forEach((n, i) => tone({ type: 'sine', f: midi(n), t: i * 0.07, dur: 0.25, vol: 0.08 })); },
    snore() { // Leo schnarcht
      noise({ dur: 1.1, vol: 0.35, f: 260, q: 0.7, type: 'lowpass' });
      tone({ type: 'sawtooth', f: 70, f2: 60, dur: 1.0, vol: 0.12, att: 0.4, filter: { f: 300 } });
      noise({ t: 1.4, dur: 0.6, vol: 0.12, f: 1800, q: 0.6 });
    },
    rain() { noise({ dur: 2.5, vol: 0.18, f: 3000, q: 0.4 }); noise({ t: 0.4, dur: 2.0, vol: 0.12, f: 5000, q: 0.5 }); },
    hail() { for (let i = 0; i < 10; i++) noise({ t: i * 0.06 + Math.random() * 0.05, dur: 0.03, vol: 0.3, f: 2500 + Math.random() * 2000, q: 2 }); },
    camera() { noise({ dur: 0.05, vol: 0.3, f: 3000, q: 1 }); noise({ t: 0.08, dur: 0.07, vol: 0.25, f: 1500, q: 1 }); },
    click() { tone({ type: 'sine', f: 450, dur: 0.04, vol: 0.06 }); },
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
  let step = 0, nextT = 0, timer = null, tempo = 88;
  function schedule() {
    const eighth = 60 / tempo / 2;
    while (nextT < ctx.currentTime + 0.25) {
      const i = step % MELODY.length, bar = Math.floor(i / 8), ch = CHORDS[bar];
      const t = nextT - ctx.currentTime;
      const m = MELODY[i];
      if (m != null) {
        let len = 1; while (len < 3 && MELODY[(i + len) % MELODY.length] == null) len++;
        tone({ type: 'triangle', f: midi(m - 12), t, dur: eighth * len * 0.95, vol: 0.26, att: 0.03, bus: musicBus });
      }
      if (i % 8 === 0 || i % 8 === 4) tone({ type: 'sine', f: midi(ch[0]), t, dur: eighth * 3.5, vol: 0.3, att: 0.02, bus: musicBus });
      tone({ type: 'sine', f: midi(ch[1 + (i % 3)]), t, dur: eighth * 0.9, vol: 0.06, bus: musicBus });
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
    play(name, arg) {
      if (!ctx || !sfxOn) return;
      try {
        if (samples[name]) return playSample(name, name === 'bleat' && arg ? 1.15 : 1);
        if (SFX[name]) SFX[name](arg);
      } catch (e) { /* egal */ }
    },
    setMusic(on) {
      musicOn = on;
      if (!ctx) return;
      musicBus.gain.setTargetAtTime(on ? 0.45 : 0, ctx.currentTime, 0.2);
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
