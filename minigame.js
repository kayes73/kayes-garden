'use strict';
/* Erntelauf – Minispiel: über das Feld laufen, ernten, am Marktstand verkaufen, verbessern */
(() => {
  const KG = window.KG;
  const $ = (s) => document.querySelector(s);
  const W = 100, H = 145;                 // Weltgröße in Einheiten
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  /* ---------- Spieldaten ---------- */
  const CROPS = [
    { e: '🥕', name: 'Karotten', grow: 4, value: 1, cost: 0 },
    { e: '🥬', name: 'Salat', grow: 6, value: 2, cost: 40 },
    { e: '🍅', name: 'Tomaten', grow: 9, value: 4, cost: 150 },
    { e: '🎃', name: 'Kürbisse', grow: 14, value: 8, cost: 450 },
    { e: '🍓', name: 'Erdbeeren', grow: 18, value: 14, cost: 1200 },
  ];
  const UPGRADES = {
    tool: { title: 'Erntewerkzeug', levels: [
      { e: '✋', name: 'Hände', v: 1 },
      { e: '🧤', name: 'Gartenhandschuhe', v: 1.7, cost: 25 },
      { e: '✂️', name: 'Gartenschere', v: 2.6, cost: 90 },
      { e: '🌙', name: 'Sichel', v: 4, cost: 300 },
      { e: '🌟', name: 'Goldene Sichel', v: 6, cost: 900 },
    ], unit: (v) => `Erntetempo ×${v}` },
    basket: { title: 'Korb', levels: [
      { e: '🧺', name: 'Kleiner Korb', v: 5 },
      { e: '🧺', name: 'Weidenkorb', v: 8, cost: 15 },
      { e: '🧺', name: 'Großer Korb', v: 12, cost: 70 },
      { e: '🛒', name: 'Schubkarre', v: 20, cost: 250 },
      { e: '🚜', name: 'Traktor-Anhänger', v: 35, cost: 800 },
    ], unit: (v) => `${v} Stück Platz` },
    shoes: { title: 'Schuhe', levels: [
      { e: '🩴', name: 'Hausschuhe', v: 24 },
      { e: '👟', name: 'Turnschuhe', v: 30, cost: 30 },
      { e: '🥾', name: 'Wanderstiefel', v: 37, cost: 140 },
      { e: '⚡', name: 'Flitzeschuhe', v: 46, cost: 450 },
    ], unit: (v) => `Tempo ${v}` },
    fert: { title: 'Dünger', levels: [
      { e: '💧', name: 'Gießkanne', v: 1 },
      { e: '🧪', name: 'Dünger', v: 0.75, cost: 60 },
      { e: '🧪', name: 'Kompost', v: 0.55, cost: 250 },
      { e: '🌈', name: 'Zauberdünger', v: 0.4, cost: 800 },
    ], unit: (v) => `Wachstum ×${Math.round(100 / v) / 100}` },
  };
  const HELPERS = [
    { name: 'Enkel Leo', cost: 200, body: '#3a7bd5', hair: '#6b4220', skin: '#f2c7a5' },
    { name: 'Enkelin Mira', cost: 650, body: '#d94f8a', hair: '#c9a23a', skin: '#f4cdb4' },
    { name: 'Sohn Klaus', cost: 1600, body: '#4a8a3a', hair: '#5a4030', skin: '#e9b995' },
    { name: 'Schwiegertochter Nicole', cost: 3500, body: '#8e5cc7', hair: '#2e2420', skin: '#f2c7a5' },
  ];
  const MILESTONES = [100, 500, 2000, 5000, 10000];
  const SEASONS = [
    { name: 'Frühling', e: '🌷', grass: '#8cc46c', stripe: 'rgba(255,255,255,.06)' },
    { name: 'Sommer', e: '☀️', grass: '#9cc455', stripe: 'rgba(255,240,150,.10)' },
    { name: 'Herbst', e: '🍂', grass: '#b5a956', stripe: 'rgba(200,110,40,.10)' },
    { name: 'Winter', e: '❄️', grass: '#cfdfe6', stripe: 'rgba(255,255,255,.35)' },
  ];

  function M() {
    const s = KG.save();
    const def = { taler: 0, total: 0, crops: 1, tool: 0, basket: 0, shoes: 0, fert: 0, helpers: 0, ms: 0, season: 0, fence: 0 };
    if (!s.mini) s.mini = {};
    for (const key in def) if (!(key in s.mini)) s.mini[key] = def[key];
    return s.mini;
  }
  const up = (k) => UPGRADES[k].levels[M()[k]].v;
  const season = () => SEASONS[M().season % 4];
  const seasonName = () => season().name + (M().season >= 4 ? ` (Jahr ${Math.floor(M().season / 4) + 1})` : '');
  const mult = () => 1 + 0.5 * M().season;  // jede Saison +50 % Taler
  const allMaxed = () => { const m = M(); return Object.keys(UPGRADES).every((k) => m[k] >= UPGRADES[k].levels.length - 1) && m.crops >= CROPS.length && m.helpers >= HELPERS.length; };

  /* ---------- Welt ---------- */
  const COUNTER = { x: 28, y: 5, w: 44, h: 13 };
  const inCounter = (p) => p.x > 22 && p.x < 78 && p.y < 26;
  let patches = [];
  function buildPatches() {
    patches = [];
    CROPS.forEach((c, i) => {
      for (let j = 0; j < 4; j++) {
        patches.push({ crop: i, x: 6 + j * 22.5, y: 34 + i * 21.5, w: 19, h: 15, t: Math.random() * c.grow, cut: 0, left: 3, age: 0, rot: 0, claim: null });
      }
    });
  }
  const ripe = (p) => p.crop < M().crops && !(p.rot > 0) && p.t >= CROPS[p.crop].grow * up('fert');
  const onPatch = (o, p) => o.x > p.x - 1 && o.x < p.x + p.w + 1 && o.y > p.y + 1 && o.y < p.y + p.h + 3;

  const player = { x: 50, y: 27, tx: null, ty: null, carry: [], phase: 0, moving: false, sellT: 0,
    body: '#26324f', hair: '#b38f55', skin: '#f4cdb4', glasses: true };
  let helpers = [];
  function syncHelpers() {
    if (M().helpers >= HELPERS.length) KG.photo && KG.photo('helpers');
    while (helpers.length < M().helpers) {
      const h = HELPERS[helpers.length];
      helpers.push({ ...h, x: 30 + helpers.length * 12, y: 26, tx: null, ty: null, carry: [], phase: 0, moving: false, sellT: 0, target: null, glasses: false });
    }
  }
  let floats = [];

  /* ---------- Kater Carlo: jagt Angelika und bringt Mäuse ---------- */
  const carlo = { x: 80, y: 28, tx: null, ty: null, phase: 0, moving: false, nap: 0, dir: 1, petCd: 0, purr: 0, hunt: 0, mouse: false, giftT: 50 + Math.random() * 40 };
  const goatActive = () => goat.state === 'sneak' || goat.state === 'eat';
  function updateCarlo(dt) {
    carlo.petCd = Math.max(0, carlo.petCd - dt);
    carlo.purr = Math.max(0, carlo.purr - dt);
    const before = carlo.x;
    // gestreichelt → Carlo geht auf Ziegenjagd
    if (carlo.hunt > 0) {
      carlo.hunt -= dt;
      if (goatActive()) {
        carlo.nap = 0; carlo.tx = goat.x; carlo.ty = goat.y;
        moveTo(carlo, 26, dt);
        if (Math.hypot(carlo.x - goat.x, carlo.y - goat.y) < 5 && goat.hitCd <= 0) {
          const big = goat.xxl && goat.hp > 1;
          shoo(false);
          if (big) { carlo.x += (carlo.x < goat.x ? -5 : 5); window.Sound && Sound.play('hiss'); return; }
          floats.push({ x: goat.x, y: goat.y - 10, text: 'Fauch! 🙀 Carlo verjagt Angelika', life: 1.6 });
          window.Sound && Sound.play('hiss'); setTimeout(() => window.Sound && Sound.play('bleat', true), 400);
          KG.photo && KG.photo('carlo_hunt');
          carlo.hunt = Math.min(carlo.hunt, 3); carlo.tx = carlo.ty = null;
        }
        if (Math.abs(carlo.x - before) > 0.001) carlo.dir = carlo.x > before ? 1 : -1;
        return;
      }
    }
    // ab und zu bringt Carlo eine Maus zum Marktstand
    if (!carlo.mouse && (carlo.giftT -= dt) <= 0) { carlo.mouse = true; carlo.nap = 0; carlo.tx = 50; carlo.ty = 22; }
    if (carlo.mouse) {
      if (carlo.tx == null) { carlo.tx = 50; carlo.ty = 22; }
      if (moveTo(carlo, 12, dt)) {
        carlo.mouse = false; carlo.giftT = 60 + Math.random() * 40;
        const bonus = Math.round(10 * mult());
        M().taler += bonus; M().total += bonus; checkMilestones(); KG.persist();
        floats.push({ x: 50, y: 14, text: `🐭 Carlo bringt eine Maus! +${bonus}`, life: 1.8 });
        window.Sound && Sound.play('mouse'); KG.photo && KG.photo('carlo_mouse');
      }
      if (Math.abs(carlo.x - before) > 0.001) carlo.dir = carlo.x > before ? 1 : -1;
      return;
    }
    if (carlo.nap > 0) { carlo.nap -= dt; return; }
    if (carlo.tx == null) {
      if (Math.random() < 0.3) { carlo.nap = 3 + Math.random() * 6; return; }
      carlo.tx = 6 + Math.random() * 88; carlo.ty = 24 + Math.random() * 115;
    }
    moveTo(carlo, 9, dt);
    if (Math.abs(carlo.x - before) > 0.001) carlo.dir = carlo.x > before ? 1 : -1;
  }
  function petCarlo() {
    carlo.nap = 0; carlo.tx = carlo.ty = null; carlo.purr = 1.5; carlo.hunt = 15;
    window.Sound && Sound.play('meow');
    floats.push({ x: carlo.x, y: carlo.y - 12, text: goatActive() ? 'Carlo nimmt die Verfolgung auf! 💢' : 'Carlo passt jetzt auf 💢', life: 1.4 });
    if (carlo.petCd <= 0) {
      carlo.petCd = 30;
      const bonus = Math.round(5 * mult());
      M().taler += bonus; M().total += bonus; checkMilestones(); KG.persist();
      floats.push({ x: carlo.x, y: carlo.y - 8, text: `Miau! +${bonus}`, life: 1.4 });
    }
  }
  /* ---------- Ziege Angelika: frisst das Gemüse ---------- */
  const goat = { x: -8, y: 60, tx: null, ty: null, phase: 0, moving: false, state: 'away', wait: 8, eatT: 0, target: null, dir: 1, xxl: false, hp: 1, hitCd: 0, xxlT: 75 + Math.random() * 45 };
  function updateGoat(dt) {
    goat.hitCd = Math.max(0, goat.hitCd - dt);
    if (goat.state === 'away') {
      goat.wait -= dt;
      goat.xxlT -= dt;
      const ripeP = patches.filter(ripe);
      if (goat.wait <= 0 && ripeP.length) {
        goat.target = ripeP[Math.floor(Math.random() * ripeP.length)];
        const left = Math.random() < 0.5;
        goat.x = left ? -6 : W + 6; goat.y = goat.target.y + goat.target.h / 2 + 2;
        goat.tx = goat.target.x + goat.target.w / 2; goat.ty = goat.y;
        goat.state = 'sneak';
        // ab und zu kommt Angelika XXL: frisst ganze Beete, muss dreimal verjagt werden
        goat.xxl = goat.xxlT <= 0; goat.hp = goat.xxl ? 3 : 1;
        if (goat.xxl) { goat.xxlT = 120 + Math.random() * 60; KG.toast('😎 Angelika XXL ist da! Sie frisst ganze Beete – dreimal antippen!'); }
        window.Sound && Sound.play('bleat');
        floats.push({ x: left ? 12 : W - 12, y: goat.y - 10, text: goat.xxl ? 'MÄÄÄH!' : 'Mäh?', life: 1.2 });
        if (!M().seenGoat) { M().seenGoat = true; KG.persist(); KG.toast('🐐 Ziege Angelika frisst dein Gemüse! Tipp sie an!'); }
      }
      return;
    }
    const before = goat.x;
    if (goat.state === 'flee') {
      // ohne Randbegrenzung aus dem Feld rennen
      goat.x += Math.sign(goat.tx - goat.x) * 30 * dt; goat.moving = true; goat.phase += dt * 14;
      if (goat.x < -5 || goat.x > W + 5) { goat.state = 'away'; goat.wait = (10 + Math.random() * 10) * (M().fence ? 2 : 1); /* Angelika kommt alle 10–20 s */ goat.x = -50; }
    } else if (goat.state === 'sneak') {
      if (moveTo(goat, goat.xxl ? 9 : 11, dt) || onPatch(goat, goat.target)) goat.state = 'eat';
    } else if (goat.state === 'eat') {
      if (!ripe(goat.target)) {
        const next = patches.filter(ripe).sort((a, b) => Math.hypot(a.x - goat.x, a.y - goat.y) - Math.hypot(b.x - goat.x, b.y - goat.y))[0];
        if (next) { goat.target = next; goat.tx = next.x + next.w / 2; goat.ty = next.y + next.h / 2 + 2; goat.state = 'sneak'; }
        else shoo(false);
      } else if ((goat.eatT += dt) > (goat.xxl ? 1.8 : 1.1)) {
        goat.eatT = 0;
        const p = goat.target;
        if (goat.xxl) p.left = 0; else p.left--;   // XXL frisst das ganze Beet auf einmal
        if (p.left <= 0) { p.t = 0; p.left = 3; p.age = 0; if (p.claim) { p.claim.target = null; p.claim = null; } }
        floats.push({ x: goat.x, y: goat.y - (goat.xxl ? 13 : 9), text: goat.xxl ? 'MAMPF! Ganzes Beet weg!' : 'Mampf!', life: 1.1 });
        window.Sound && Sound.play('crunch');
      }
    }
    if (Math.abs(goat.x - before) > 0.001) goat.dir = goat.x > before ? 1 : -1;
    if (goat.state !== 'flee' && goat.hitCd <= 0 && Math.hypot(player.x - goat.x, player.y - goat.y) < (goat.xxl ? 8 : 6)) shoo(true);
  }
  function shoo(byPlayer) {
    if (goat.state === 'away' || goat.state === 'flee' || goat.hitCd > 0) return;
    if (goat.xxl && goat.hp > 1) {
      goat.hp--; goat.hitCd = 0.8;
      goat.x += (goat.x < W / 2 ? -3 : 3);
      floats.push({ x: goat.x, y: goat.y - 14, text: `Mäh!! Noch ${goat.hp}× antippen`, life: 1.1 });
      window.Sound && Sound.play('bleat', true);
      return;
    }
    if (goat.xxl) {
      const bonus = Math.round(20 * mult());
      M().taler += bonus; M().total += bonus; checkMilestones(); KG.persist();
      floats.push({ x: goat.x, y: goat.y - 16, text: `🏅 Ziegenbändigerin! +${bonus}`, life: 1.8 });
      goat.xxl = false;
    }
    goat.state = 'flee'; goat.target = null;
    if (byPlayer) window.Sound && Sound.play('bleat', true);
    goat.tx = goat.x < W / 2 ? -12 : W + 12; goat.ty = goat.y;
    if (byPlayer) floats.push({ x: goat.x, y: goat.y - 9, text: 'Mäh! Verjagt!', life: 1.2 });
  }
  function drawGoat() {
    if (goat.state === 'away') return;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(goat.x, goat.y + 0.3, 3.2, 1, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(goat.x, goat.y - 2.8 + (goat.state === 'eat' ? Math.sin(performance.now() / 120) * 0.3 : 0));
    if (goat.dir > 0) ctx.scale(-1, 1);
    const sz = goat.xxl ? 11 : 7;
    emoji('🐐', 0, 0, sz);
    if (goat.xxl) emoji('🕶️', -sz * 0.32, -sz * 0.18, sz * 0.38);
    ctx.restore();
    ctx.font = `700 2.2px system-ui,sans-serif`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(120,30,20,.8)'; ctx.lineWidth = 0.5; const nm = goat.xxl ? `Angelika XXL ${'❤'.repeat(goat.hp)}` : 'Angelika'; ctx.strokeText(nm, goat.x, goat.y + 2.6); ctx.fillText(nm, goat.x, goat.y + 2.6);
    if (goat.state === 'eat') emoji('❗', goat.x, goat.y - (goat.xxl ? 14 : 10), 3.5);
  }

  function drawCarlo() {
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(carlo.x, carlo.y + 0.3, 3, 0.9, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(carlo.x, carlo.y - 2.4 + (carlo.moving ? Math.abs(Math.sin(carlo.phase)) * -0.4 : 0));
    if (carlo.dir < 0) ctx.scale(-1, 1);
    emoji(carlo.nap > 0 && carlo.purr <= 0 ? '🐈' : '🐈', 0, 0, 6);
    ctx.restore();
    if (carlo.mouse) emoji('🐭', carlo.x + carlo.dir * 3, carlo.y - 2, 3);
    if (carlo.nap > 0 && carlo.purr <= 0 && carlo.hunt <= 0) emoji('💤', carlo.x + 3, carlo.y - 6, 3);
    if (carlo.hunt > 0) emoji('💢', carlo.x, carlo.y - 7, 3);
    else if (carlo.purr > 0) emoji('💕', carlo.x, carlo.y - 7, 3);
    ctx.font = `600 2.2px system-ui,sans-serif`; ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Carlo', carlo.x, carlo.y + 2.4);
  }

  /* ---------- Team Sum-Sum: Bienenschwarm macht alles reif ---------- */
  let swarm = null, swarmT = 35 + Math.random() * 30;
  function updateSwarm(dt) {
    if (!swarm) {
      if ((swarmT -= dt) > 0) return;
      const rows = [...Array(M().crops).keys()];
      const row = rows[Math.floor(Math.random() * rows.length)];
      const left = Math.random() < 0.5;
      swarm = { x: left ? -8 : W + 8, y: 34 + row * 21.5 + 7.5, dir: left ? 1 : -1 };
      floats.push({ x: 50, y: swarm.y - 10, text: '🐝 Team Sum-Sum schwärmt aus!', life: 1.8 });
      window.Sound && Sound.play('buzz');
      return;
    }
    swarm.x += swarm.dir * 13 * dt;
    for (const p of patches) {
      if (p.crop >= M().crops || p.rot > 0) continue;
      if (Math.abs(p.y + p.h / 2 - swarm.y) < 6 && swarm.x > p.x && swarm.x < p.x + p.w) {
        const g = CROPS[p.crop].grow * up('fert');
        if (p.t < g) { p.t = g; p.age = 0; floats.push({ x: p.x + p.w / 2, y: p.y + 2, text: '✨', life: 0.8, emoji: true }); }
      }
    }
    if (player.stingCd <= 0 && Math.hypot(player.x - swarm.x, player.y - 4 - swarm.y) < 7) {
      player.slow = 4; player.stingCd = 8;
      floats.push({ x: player.x, y: player.y - 14, text: 'Autsch! 🐝', life: 1.4 });
      window.Sound && Sound.play('buzz'); KG.photo && KG.photo('stung');
    }
    if (swarm.x < -10 || swarm.x > W + 10) { swarm = null; swarmT = 40 + Math.random() * 30; }
  }
  function drawSwarm() {
    if (!swarm) return;
    const t = performance.now() / 100;
    for (let i = 0; i < 6; i++) emoji('🐝', swarm.x + Math.sin(t + i * 1.7) * 3.5, swarm.y + Math.cos(t * 1.3 + i) * 2.5, 3.2);
    ctx.font = `700 2.2px system-ui,sans-serif`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(120,90,0,.8)'; ctx.lineWidth = 0.5;
    ctx.strokeText('Team Sum-Sum', swarm.x, swarm.y + 5.5); ctx.fillText('Team Sum-Sum', swarm.x, swarm.y + 5.5);
  }

  /* ---------- Wetter: Regen und Hagel ---------- */
  let weather = null, weatherT = 45 + Math.random() * 30;
  function updateWeather(dt) {
    if (!weather) {
      if ((weatherT -= dt) > 0) return;
      const type = Math.random() < 0.6 ? 'rain' : 'hail';
      weather = { type, t: type === 'rain' ? 18 : 12, tick: 3, sound: 4.4 };
      floats.push({ x: 50, y: 30, text: type === 'rain' ? '🌧️ Regen! Alles wächst schneller' : '🌨️ Hagel! Tippe Beete an, um sie abzudecken', life: 2.4 });
      window.Sound && Sound.play(type === 'rain' ? 'rain' : 'hail');
      if (type === 'rain') KG.photo && KG.photo('rain');
      return;
    }
    weather.t -= dt;
    if (weather.type === 'rain' && (weather.sound -= dt) <= 0 && weather.t > 1) { weather.sound = 4.4; window.Sound && Sound.play('rain'); }
    if (weather.type === 'hail' && (weather.tick -= dt) <= 0) {
      weather.tick = 3;
      window.Sound && Sound.play('hail');
      for (const p of patches) {
        if (p.crop >= M().crops || p.rot > 0 || p.cover) continue;
        const g = CROPS[p.crop].grow * up('fert');
        if (p.t >= g) { p.left--; if (p.left <= 0) { p.t = 0; p.left = 3; p.age = 0; if (p.claim) { p.claim.target = null; p.claim = null; } } }
        else p.t = Math.max(0, p.t - 2);
        floats.push({ x: p.x + p.w / 2, y: p.y + 3, text: '💥', life: 0.6, emoji: true });
      }
    }
    if (weather.t <= 0) { patches.forEach((p) => { p.cover = false; }); weather = null; weatherT = 50 + Math.random() * 40; }
  }
  function drawWeather() {
    if (!weather) return;
    const t = performance.now() / 1000;
    if (weather.type === 'rain') {
      ctx.fillStyle = 'rgba(40,70,120,.12)'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(200,225,255,.75)'; ctx.lineWidth = 0.3;
      ctx.beginPath();
      for (let i = 0; i < 70; i++) { const x = (i * 37.3 + t * 8) % W, y = (i * 53.7 + t * 70) % H; ctx.moveTo(x, y); ctx.lineTo(x - 0.8, y + 3); }
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(80,90,110,.15)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 45; i++) { ctx.beginPath(); ctx.arc((i * 41.1 + t * 5) % W, (i * 67.3 + t * 55) % H, 0.55, 0, 7); ctx.fill(); }
    }
  }

  /* ---------- Bewegung & Logik ---------- */
  function moveTo(o, speed, dt) {
    if (o.tx == null) { o.moving = false; return true; }
    const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy);
    if (d < 0.6) { o.tx = o.ty = null; o.moving = false; return true; }
    const step = Math.min(d, speed * dt);
    o.x += (dx / d) * step; o.y += (dy / d) * step;
    o.x = Math.max(2, Math.min(W - 2, o.x)); o.y = Math.max(20, Math.min(H - 2, o.y));
    o.moving = true; o.phase += dt * 14;
    return false;
  }

  function harvestAt(o, speed, cap, dt) {
    if (o.carry.length >= cap) return false;
    const p = (o.target && ripe(o.target) && onPatch(o, o.target)) ? o.target : patches.find((q) => ripe(q) && onPatch(o, q));
    if (!p) return false;
    p.cut += dt * speed;
    if (p.cut >= 0.7) {
      p.cut = 0;
      p.left--;
      if (p.left <= 0) { p.t = 0; p.left = 3; p.age = 0; if (p.claim) p.claim.target = null; p.claim = null; }
      o.carry.push(p.crop);
      if (p.crop === 3) KG.photo && KG.photo('pumpkin');
      if (p.crop === 4) KG.photo && KG.photo('berry');
      if (o === player) window.Sound && Sound.play('harvest');
      floats.push({ x: p.x + p.w / 2, y: p.y + 2, text: CROPS[p.crop].e, life: 0.8, emoji: true });
    }
    return true;
  }

  /* ---------- Verkaufen am Marktstand ---------- */
  let saveTimer = 0;
  function sellAt(o, dt) {
    if (!inCounter(o) || !o.carry.length) { o.sellT = 0; return; }
    o.sellT += dt;
    while (o.sellT > 0.07 && o.carry.length) {
      o.sellT -= 0.07;
      const v = Math.round(CROPS[o.carry.pop()].value * mult());
      const m = M();
      m.taler += v; m.total += v;
      floats.push({ x: o.x + (Math.random() - 0.5) * 6, y: o.y - 11, text: '+' + v, life: 0.9 });
      if (o === player && o.carry.length % 3 === 0) window.Sound && Sound.play('coin');
      checkMilestones();
      saveTimer = 2;
    }
  }

  function checkMilestones() {
    const m = M();
    while (m.ms < MILESTONES.length && m.total >= MILESTONES[m.ms]) {
      m.ms++;
      KG.save().stars += 1;
      KG.toast(`🎉 ${MILESTONES[m.ms - 1]} Taler verdient – +1 ⭐ für den Garten!`);
      KG.persist();
    }
  }

  /* ---------- Helfer: ernten zuerst, was bald verfault ---------- */
  function bestPatchFor(h) {
    let best = null, bs = -1e9;
    for (const p of patches) {
      if (!ripe(p) || p.claim) continue;
      const d = Math.hypot(p.x + p.w / 2 - h.x, p.y + p.h / 2 - h.y);
      const score = (p.age || 0) * 3 - d;   // alte (bald faule) Beete bevorzugen
      if (score > bs) { bs = score; best = p; }
    }
    return best;
  }
  function updateHelper(h, dt) {
    const cap = 4;
    if (h.target && (!ripe(h.target) || h.target.claim !== h)) h.target = null;
    if (h.carry.length >= cap || (h.carry.length && !h.target && !bestPatchFor(h))) {
      if (h.target) { h.target.claim = null; h.target = null; }
      if (!inCounter(h) && (h.tx == null || h.ty > 24)) { h.tx = 34 + Math.random() * 32; h.ty = 22; }
      moveTo(h, 18, dt);
      sellAt(h, dt);
      return;
    }
    if (!h.target) {
      const best = bestPatchFor(h);
      if (best) { h.target = best; best.claim = h; h.tx = best.x + best.w / 2; h.ty = best.y + best.h / 2 + 2; }
      else if (h.tx == null && Math.random() < dt * 0.5) { h.tx = 20 + Math.random() * 60; h.ty = 24 + Math.random() * 4; }
    }
    const arrived = moveTo(h, 18, dt);
    if (h.target && (arrived || onPatch(h, h.target))) harvestAt(h, 0.8, cap, dt);
  }

  /* ---------- Wachsen, Verfaulen, Sperren ---------- */
  const ripeLife = (p) => 14 + CROPS[p.crop].grow * 0.8;  // so lange bleibt reifes Gemüse frisch
  const BLOCK = 8;                                        // so lange ist ein verfaultes Beet gesperrt
  function updatePatches(dt) {
    const fert = up('fert');
    for (const p of patches) {
      if (p.crop >= M().crops) continue;
      if (p.rot > 0) {
        p.rot -= dt;
        if (p.rot <= 0) { p.rot = 0; p.t = 0; p.left = 3; p.age = 0; }
        continue;
      }
      if (p.t < CROPS[p.crop].grow * fert) { p.t += dt * (weather && weather.type === 'rain' ? 2 : 1); p.age = 0; continue; }
      p.age = (p.age || 0) + dt;
      if (p.age > ripeLife(p)) {
        p.rot = BLOCK; p.age = 0; p.cut = 0;
        if (p.claim) { p.claim.target = null; p.claim = null; }
        floats.push({ x: p.x + p.w / 2, y: p.y + 3, text: 'verfault! 🤢', life: 1.4 });
      }
    }
  }

  function update(dt) {
    updatePatches(dt);
    player.slow = Math.max(0, (player.slow || 0) - dt); player.stingCd = Math.max(0, (player.stingCd || 0) - dt);
    moveTo(player, up('shoes') * (player.slow > 0 ? 0.5 : 1) * (weather && weather.type === 'rain' ? 0.75 : 1), dt);
    player.harvesting = harvestAt(player, up('tool'), up('basket'), dt);
    sellAt(player, dt);
    syncHelpers();
    for (const h of helpers) updateHelper(h, dt);
    updateCarlo(dt);
    updateGoat(dt);
    updateSwarm(dt);
    updateWeather(dt);
    for (const f of floats) { f.life -= dt; f.y -= dt * 8; }
    floats = floats.filter((f) => f.life > 0);
    if (saveTimer > 0 && (saveTimer -= dt) <= 0) KG.persist();
  }

  /* ---------- Zeichnen ---------- */
  const cv = $('#run-canvas');
  const ctx = cv.getContext('2d');
  let k = 4;

  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function emoji(e, x, y, size) { ctx.fillStyle = '#000'; ctx.font = `${size}px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, x, y); }

  function drawGround() {
    ctx.fillStyle = season().grass; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = season().stripe;
    for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 4);
    ctx.fillStyle = '#e4cf9c'; rr(-2, -2, W + 4, 30, 4); ctx.fill();
    ctx.fillStyle = '#d6bd85'; for (let x = 4; x < W; x += 9) { ctx.beginPath(); ctx.arc(x, 24 + (x % 3), 0.7, 0, 7); ctx.fill(); }
    const sn = M().season % 4;
    if (sn === 2) for (let i = 0; i < 14; i++) emoji('🍂', (i * 37) % 97 + 2, 30 + ((i * 53) % 110), 3);
    if (sn === 3) { ctx.fillStyle = '#fff'; const t = performance.now() / 1000; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc((i * 29 + Math.sin(t + i) * 3) % 100, (i * 41 + t * 6) % H, 0.45, 0, 7); ctx.fill(); } }
    if (sn === 1) for (let i = 0; i < 8; i++) emoji('🌼', (i * 43) % 95 + 3, 32 + ((i * 67) % 108), 2.6);
  }

  function drawCounter() {
    const c = COUNTER;
    ctx.fillStyle = '#7a4f2a'; ctx.fillRect(c.x + 2, c.y + 2, 1.6, c.h); ctx.fillRect(c.x + c.w - 3.6, c.y + 2, 1.6, c.h);
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#d9443a'; ctx.fillRect(c.x - 2 + i * (c.w + 4) / 8, c.y - 1, (c.w + 4) / 8 + 0.2, 5); }
    ctx.fillStyle = '#b07a45'; rr(c.x, c.y + 7, c.w, 7, 1.2); ctx.fill();
    ctx.fillStyle = '#8d5c30'; ctx.fillRect(c.x, c.y + 11.5, c.w, 2.5);
    emoji('🧺', c.x + 7, c.y + 7.5, 5); emoji('⚖️', c.x + c.w / 2, c.y + 7, 5); emoji('💶', c.x + c.w - 7, c.y + 7.5, 5);
    ctx.fillStyle = '#fff'; ctx.font = `bold 2.2px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('MARKTSTAND', c.x + c.w / 2, c.y + 12.8);
  }

  function drawPatch(p) {
    const c = CROPS[p.crop];
    const locked = p.crop >= M().crops;
    ctx.fillStyle = locked ? 'rgba(90,60,35,.35)' : '#7b5232'; rr(p.x, p.y, p.w, p.h, 2); ctx.fill();
    ctx.strokeStyle = locked ? 'rgba(60,40,20,.25)' : '#5f3e24'; ctx.lineWidth = 0.5;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(p.x + 1.5, p.y + (p.h * i) / 4); ctx.lineTo(p.x + p.w - 1.5, p.y + (p.h * i) / 4); ctx.stroke(); }
    if (locked) return;
    const g = p.t / (c.grow * up('fert'));
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    if (p.rot > 0) {
      [[-4.5, -2.5], [4.5, -2.5], [0, 2.5]].slice(0, p.left).forEach(([dx, dy]) => emoji(c.e, cx + dx, cy + dy + 1, 5.5));
      ctx.fillStyle = 'rgba(60,40,15,.7)'; rr(p.x, p.y, p.w, p.h, 2); ctx.fill();
      const tt = performance.now() / 250;
      emoji('🪰', cx + Math.sin(tt) * 5, cy - 2 + Math.cos(tt * 1.3) * 2, 3);
      emoji('🪰', cx + Math.cos(tt * 0.8) * 4, cy + 2 + Math.sin(tt * 1.1) * 2, 2.6);
      ctx.fillStyle = '#fff'; ctx.font = `bold 2.6px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`🚫 gesperrt ${Math.ceil(p.rot)} s`, cx, p.y + p.h - 2);
      return;
    }
    if (p.cover) {
      ctx.fillStyle = 'rgba(70,130,200,.55)'; rr(p.x - 0.5, p.y - 0.5, p.w + 1, p.h + 1, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 0.4;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(p.x + (p.w * i) / 4, p.y); ctx.lineTo(p.x + (p.w * i) / 4, p.y + p.h); ctx.stroke(); }
      emoji('⛺', p.x + p.w - 3, p.y + 3, 3.5);
    }
    if (g >= 1 && p.age > ripeLife(p) - 4) {
      const blink = Math.sin(performance.now() / 120) > 0;
      ctx.strokeStyle = blink ? '#ffcc00' : '#e53935'; ctx.lineWidth = 0.8; rr(p.x, p.y, p.w, p.h, 2); ctx.stroke();
    }
    if (g >= 1) {
      const bob = Math.sin(performance.now() / 300 + p.x) * 0.4;
      [[-4.5, -2.5], [4.5, -2.5], [0, 2.5]].slice(0, p.left).forEach(([dx, dy]) => emoji(c.e, cx + dx, cy + dy + bob, 6.5));
    } else if (g > 0.25) {
      const s = 2.5 + g * 3.5;
      for (const [dx, dy] of [[-4.5, -2.5], [4.5, -2.5], [0, 2.5]]) emoji('🌱', cx + dx, cy + dy, s);
    } else {
      ctx.fillStyle = '#4e321d';
      for (const [dx, dy] of [[-4.5, -2.5], [4.5, -2.5], [0, 2.5]]) { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 0.8, 0, 7); ctx.fill(); }
    }
    if (p.cut > 0) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, 6, -Math.PI / 2, -Math.PI / 2 + (p.cut / 0.7) * Math.PI * 2); ctx.stroke();
    }
  }

  function drawLockedRows() {
    const m = M();
    CROPS.forEach((c, i) => {
      if (i < m.crops) return;
      const y = 34 + i * 21.5;
      ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(20, y + 4, 60, 7, 3.5); ctx.fill();
      ctx.fillStyle = '#4a3a20'; ctx.font = `bold 3.2px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`🔒 ${c.name} · ${c.cost} Taler`, 50, y + 7.6);
    });
  }

  function drawPerson(o) {
    const { x, y } = o;
    const sw = o.moving ? Math.sin(o.phase) : 0;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x, y + 0.3, 2.8, 1, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3b2e2a'; ctx.lineWidth = 0.9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 0.8, y - 2.6); ctx.lineTo(x - 0.8 + sw * 0.9, y); ctx.moveTo(x + 0.8, y - 2.6); ctx.lineTo(x + 0.8 - sw * 0.9, y); ctx.stroke();
    ctx.fillStyle = o.body;
    ctx.beginPath(); ctx.moveTo(x - 2.3, y - 2.2); ctx.lineTo(x + 2.3, y - 2.2); ctx.lineTo(x + 1.5, y - 6); ctx.lineTo(x - 1.5, y - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 0.7, y - 6); ctx.lineTo(x + 0.7, y - 6); ctx.lineTo(x, y - 4.9); ctx.fill();
    ctx.fillStyle = o.skin;
    ctx.beginPath(); ctx.arc(x - 2.2, y - 4 + sw * 0.4, 0.7, 0, 7); ctx.arc(x + 2.2, y - 4 - sw * 0.4, 0.7, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 8, 2.1, 0, 7); ctx.fill();
    ctx.fillStyle = o.hair;
    ctx.beginPath(); ctx.arc(x, y - 8.4, 2.3, Math.PI, 0); ctx.lineTo(x + 2.3, y - 7); ctx.lineTo(x + 1.6, y - 7.6); ctx.lineTo(x - 1.6, y - 7.6); ctx.lineTo(x - 2.3, y - 7); ctx.fill();
    ctx.fillStyle = '#3a2a22'; ctx.beginPath(); ctx.arc(x - 0.75, y - 7.8, 0.28, 0, 7); ctx.arc(x + 0.75, y - 7.8, 0.28, 0, 7); ctx.fill();
    if (o.glasses) {
      ctx.strokeStyle = '#4d3f4a'; ctx.lineWidth = 0.22;
      ctx.beginPath(); ctx.arc(x - 0.75, y - 7.8, 0.65, 0, 7); ctx.moveTo(x + 1.4, y - 7.8); ctx.arc(x + 0.75, y - 7.8, 0.65, 0, 7); ctx.stroke();
    }
    ctx.strokeStyle = '#a0524a'; ctx.lineWidth = 0.25; ctx.beginPath(); ctx.arc(x, y - 7.3, 0.6, 0.2, Math.PI - 0.2); ctx.stroke();
    if (o.carry.length) {
      const cap = o === player ? up('basket') : 4;
      const label = `${CROPS[o.carry[o.carry.length - 1]].e} ${o.carry.length}/${cap}`;
      ctx.font = `bold 2.6px system-ui,sans-serif`;
      const w = ctx.measureText(label).width + 2.4;
      ctx.fillStyle = o.carry.length >= cap ? '#e53935' : '#fff'; rr(x - w / 2, y - 14, w, 3.8, 1.9); ctx.fill();
      ctx.fillStyle = o.carry.length >= cap ? '#fff' : '#3a2a00'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y - 12.05);
    }
    if (o.name) {
      ctx.font = `600 2.2px system-ui,sans-serif`; ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.textAlign = 'center';
      ctx.fillText(o.name.split(' ').pop(), x, y + 2.6);
    }
  }

  function draw() {
    ctx.setTransform(k, 0, 0, k, 0, 0);
    drawGround();
    drawCounter();
    for (const p of patches) drawPatch(p);
    drawLockedRows();
    if (player.tx != null) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.arc(player.tx, player.ty, 1.6, 0, 7); ctx.stroke(); }
    [player, ...helpers, carlo, goat].sort((a, b) => a.y - b.y).forEach((o) => (o === carlo ? drawCarlo() : o === goat ? drawGoat() : drawPerson(o)));
    if (weather && weather.type === 'rain') emoji('☂️', player.x, player.y - 12, 7);
    if (player.slow > 0) emoji('😵', player.x + 3, player.y - 10, 3);
    drawSwarm();
    drawWeather();
    for (const f of floats) {
      ctx.globalAlpha = Math.min(1, f.life * 2);
      if (f.emoji) emoji(f.text, f.x, f.y, 4);
      else { ctx.font = `800 3.2px system-ui,sans-serif`; ctx.fillStyle = '#ffd84d'; ctx.strokeStyle = '#7a4f00'; ctx.lineWidth = 0.5; ctx.textAlign = 'center'; ctx.strokeText(f.text, f.x, f.y); ctx.fillText(f.text, f.x, f.y); }
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- HUD & Laden ---------- */
  function hud() {
    const m = M();
    $('#run-taler').textContent = '💶 ' + m.taler;
    $('#run-info').textContent = `${weather ? (weather.type === 'rain' ? '🌧️ ' : '🌨️ ') : ''}${season().e} ${seasonName()} · ${UPGRADES.tool.levels[m.tool].e} · 🧺 ${player.carry.length}/${up('basket')}`;
    const next = MILESTONES[m.ms];
    $('#run-goal').textContent = next ? `Nächster ⭐ bei ${next} verdienten Talern (${m.total}/${next})` : 'Alle Sterne-Belohnungen geholt!';
  }

  function renderShop() {
    const m = M();
    const box = $('#run-shop-list');
    box.innerHTML = '';
    const nextS = SEASONS[(m.season + 1) % 4];
    const info = document.createElement('div'); info.className = 'mrow';
    if (allMaxed()) {
      info.classList.add('season');
      info.innerHTML = `<span class="me">${nextS.e}</span><span class="mt"><b>Alles geschafft! Neue Saison: ${nextS.name}</b><small>Alles fängt von vorne an, aber jeder Verkauf bringt dauerhaft +50 % mehr Taler (dann ×${mult() + 0.5}). Belohnung: 2 ⭐ für den Garten.</small></span>`;
      const b = document.createElement('button'); b.className = 'gold'; b.textContent = 'Starten'; b.onclick = newSeason; info.appendChild(b);
    } else {
      info.innerHTML = `<span class="me">${season().e}</span><span class="mt"><b>Saison: ${seasonName()}</b><small>Taler-Bonus ×${mult()}. Kauf alles, dann beginnt die nächste Saison mit noch mehr Bonus.</small></span>`;
    }
    box.appendChild(info);
    const add = (icon, title, sub, cost, fn, done) => {
      const r = document.createElement('div'); r.className = 'mrow';
      r.innerHTML = `<span class="me">${icon}</span><span class="mt"><b>${title}</b><small>${sub}</small></span>`;
      if (done) { const s = document.createElement('span'); s.className = 'left'; s.textContent = done; r.appendChild(s); }
      else { const b = document.createElement('button'); b.className = 'gold'; b.textContent = `${cost} 💶`; b.disabled = m.taler < cost; b.onclick = fn; r.appendChild(b); }
      box.appendChild(r);
    };
    for (const key of Object.keys(UPGRADES)) {
      const u = UPGRADES[key], cur = u.levels[m[key]], nxt = u.levels[m[key] + 1];
      if (nxt) add(nxt.e, `${u.title}: ${nxt.name}`, `jetzt: ${cur.name} → ${u.unit(nxt.v)}`, nxt.cost, () => buy(() => { m[key]++; }, nxt.cost));
      else add(cur.e, `${u.title}: ${cur.name}`, u.unit(cur.v), 0, null, '✓ beste Stufe');
    }
    const nc = CROPS[m.crops];
    if (nc) add(nc.e, `Neues Beet: ${nc.name}`, `${nc.value} Taler pro Stück`, nc.cost, () => buy(() => { m.crops++; }, nc.cost));
    else add('🌾', 'Alle Beete freigeschaltet', '', 0, null, '✓');
    if (!m.fence) add('🚧', 'Gartenzaun', 'Ziege Angelika kommt nur noch halb so oft', 500, () => buy(() => { m.fence = 1; }, 500));
    else add('🚧', 'Gartenzaun', 'Angelika kommt nur noch halb so oft', 0, null, '✓ gebaut');
    const nh = HELPERS[m.helpers];
    if (nh) add('🧑‍🌾', `Helfer: ${nh.name}`, 'Erntet selbstständig und bringt alles zum Marktstand', nh.cost, () => buy(() => { m.helpers++; }, nh.cost));
    else add('👨‍👩‍👧‍👦', 'Die ganze Familie hilft mit', '', 0, null, '✓');
  }
  function newSeason() {
    if (!allMaxed()) return;
    KG.showModal(`<h2>Neue Saison? ${SEASONS[(M().season + 1) % 4].e}</h2><p>Werkzeug, Korb, Schuhe, Dünger, Beete und Helfer gehen zurück auf den Anfang, und deine Taler werden verbraucht. Dafür gibt es <b>2 ⭐</b> und dauerhaft <b>+50 % Taler</b> pro Verkauf.</p>`,
      [{ label: 'Ja, neue Saison!', cls: 'primary', fn: () => {
        const m = M();
        Object.assign(m, { taler: 0, crops: 1, tool: 0, basket: 0, shoes: 0, fert: 0, helpers: 0, season: m.season + 1 });
        KG.save().stars += 2;
        helpers = []; player.carry = []; buildPatches();
        KG.persist();
        $('#run-shop').classList.add('hidden');
        KG.toast(`${season().e} Willkommen im ${season().name}! +2 ⭐`);
        KG.photo && KG.photo('season');
        window.Sound && Sound.play('win');
        hud();
      } }, { label: 'Noch nicht' }]);
  }

  function buy(fn, cost) {
    const m = M();
    if (m.taler < cost) return;
    m.taler -= cost; fn(); KG.persist();
    KG.toast('Gekauft!');
    window.Sound && Sound.play('coin');
    renderShop(); hud();
  }

  /* ---------- Steuerung ---------- */
  let holding = false;
  function toWorld(e) {
    const r = cv.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  }
  cv.addEventListener('pointerdown', (e) => {
    const [wx, wy] = toWorld(e);
    // Angelika antippen verjagt sie
    if (goatActive() && Math.hypot(wx - goat.x, wy - (goat.y - (goat.xxl ? 4.5 : 2.8))) < (goat.xxl ? 8 : 6)) { shoo(true); return; }
    // Carlo streicheln (nur direkt auf ihn tippen)
    if (Math.hypot(wx - carlo.x, wy - (carlo.y - 2.5)) < 3.5) { petCarlo(); return; }
    // bei Hagel: Beet abdecken UND hinlaufen
    if (weather && weather.type === 'hail') {
      const p = patches.find((q) => q.crop < M().crops && wx > q.x && wx < q.x + q.w && wy > q.y && wy < q.y + q.h);
      if (p && !p.cover) { p.cover = true; window.Sound && Sound.play('click'); KG.photo && KG.photo('hail'); }
    }
    holding = true; [player.tx, player.ty] = [wx, wy];
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
  });
  cv.addEventListener('pointermove', (e) => { if (holding) [player.tx, player.ty] = toWorld(e); });
  cv.addEventListener('pointerup', () => { holding = false; });
  cv.addEventListener('pointercancel', () => { holding = false; });

  function resize() {
    const wrap = $('#run-wrap');
    const availH = window.innerHeight - wrap.getBoundingClientRect().top - 70;
    const w = Math.max(200, Math.min(wrap.clientWidth, availH / (H / W)));
    cv.style.width = w + 'px'; cv.style.height = (w * H) / W + 'px';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr); cv.height = Math.round((w * H * dpr) / W);
    k = cv.width / W;
  }
  window.addEventListener('resize', () => { if (KG.activeScreen() === 'run') resize(); });

  /* ---------- Schleife ---------- */
  let last = 0, running = false, hudT = 0;
  function frame(t) {
    if (KG.activeScreen() !== 'run') { running = false; KG.persist(); return; }
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    update(dt); draw();
    if ((hudT -= dt) <= 0) { hud(); hudT = 0.2; }
    requestAnimationFrame(frame);
  }

  function open() {
    if (!patches.length) buildPatches();
    KG.showScreen('run');
    window.Sound && Sound.setTempo(100);
    resize(); hud();
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    if (!M().seenIntro) {
      M().seenIntro = true; KG.persist();
      KG.showModal('<h2>Erntelauf 🥕</h2><p>Tippe aufs Feld, und Elisabeth läuft dorthin. Bleib auf einem reifen Beet stehen, um zu ernten.</p><p>Bring die Ernte zum <b>Marktstand</b> oben und verdiene Taler 💶.</p><p>Reifes Gemüse, das zu lange liegt, <b>verfault</b> – dann ist das Beet eine Weile gesperrt.</p><p>Im Laden kaufst du bessere Werkzeuge, größere Körbe, neue Beete und Helfer aus der Familie.</p><p>Vorsicht vor <b>Ziege Angelika</b> 🐐 – sie frisst dein Gemüse! Tipp sie an, um sie zu verjagen. Kater <b>Carlo</b> 🐈 freut sich übers Streicheln und jagt Angelika dann vom Feld.</p><p>Ab und zu schwärmt <b>Team Sum-Sum</b> 🐝 aus und macht alles reif – aber nicht zu nah ran! Bei <b>Hagel</b> tippst du Beete an, um sie abzudecken.</p>',
        [{ label: 'Los geht’s!', cls: 'primary' }]);
    }
  }

  $('#run-btn').onclick = open;
  $('#run-back').onclick = () => { KG.persist(); window.Sound && Sound.setTempo(88); KG.goGarden(); };
  $('#run-shop-btn').onclick = () => { renderShop(); $('#run-shop').classList.remove('hidden'); };
  $('#run-shop-close').onclick = () => $('#run-shop').classList.add('hidden');

  window.__run = { setXXL: () => { goat.xxlT = 0; }, swarm: () => swarm, setSwarmT: (v) => { swarmT = v; }, weather: () => weather, setWeatherT: (v) => { weatherT = v; }, goat, shoo, carlo, newSeason, allMaxed, player, patches: () => patches, helpers: () => helpers, M, update, draw };
})();
