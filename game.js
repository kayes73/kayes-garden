'use strict';
/* Elisabeth's Garten – ein Match-3-Gartenspiel */
(() => {
  const SIZE = 8;
  const TILES = ['🌸', '🍎', '🍋', '🍇', '🍀', '💧'];
  const BOX = '📦';
  const SAVE_KEY = 'kayes-garden-v1';

  const $ = (s) => document.querySelector(s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const key = (r, c) => r + ',' + c;
  const unkey = (k) => k.split(',').map(Number);
  const inside = (r, c) => r >= 0 && r < SIZE && c >= 0 && c < SIZE;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ================= Speicherstand ================= */
  function loadSave() {
    const def = { level: 1, stars: 0, done: [], coins: 0, points: 0, inv: {}, prod: {}, owned: [], orders: [], quests: [] };
    try { return Object.assign(def, JSON.parse(localStorage.getItem(SAVE_KEY)) || {}); }
    catch (e) { return def; }
  }
  let save = loadSave();
  // alte Namen in gespeicherten Bestellungen umbenennen
  const RENAME = { 'Enkelin Mia': 'Enkelin Mira', 'Familie Yılmaz': 'Familie Janssen' };
  (save.orders || []).forEach((o) => { if (RENAME[o.who]) o.who = RENAME[o.who]; });
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* egal */ } }

  /* ================= Garten ================= */
  // Jeder Bereich hat eigene Aufgaben und Bildelemente.
  // x/y in % der Fläche, s = Größe in % der Breite; before = verschwindet, wenn erledigt
  const AREAS = [
    {
      id: 'main', name: 'Hauptgarten', full: 'Der Hauptgarten', bg: '',
      intro: 'Hallo, ich bin Elisabeth! Mein Garten ist total verwildert. Hilfst du mir? Spiel Level, verdiene Sterne ⭐ und erledige damit Aufgaben.',
      tasks: [
        { id: 'weeds', name: 'Unkraut jäten', cost: 1, say: 'Wow, das Unkraut ist weg! Jetzt sieht man wieder, wie schön der Garten mal war.' },
        { id: 'path', name: 'Gartenweg legen', cost: 1, say: 'Ein richtiger Weg! Jetzt bleiben die Schuhe sauber.' },
        { id: 'fountain', name: 'Brunnen reparieren', cost: 2, say: 'Hörst du das Plätschern? Der Brunnen läuft wieder!' },
        { id: 'flowers', name: 'Blumenbeet pflanzen', cost: 1, say: 'Tulpen und Sonnenblumen – meine Lieblinge!' },
        { id: 'bench', name: 'Bank aufstellen', cost: 1, say: 'Endlich ein Platz für eine Pause.' },
        { id: 'tree', name: 'Apfelbaum pflanzen', cost: 2, say: 'In ein paar Jahren gibt es hier Apfelkuchen!' },
        { id: 'pond', name: 'Teich anlegen', cost: 2, say: 'Schau mal, da ist schon eine Ente eingezogen!' },
        { id: 'birds', name: 'Vogelhaus aufhängen', cost: 1, say: 'Die Vögel singen schon ihr Dankeslied.' },
        { id: 'lanterns', name: 'Laternen aufstellen', cost: 1, say: 'Abends leuchtet der Garten jetzt so gemütlich.' },
        { id: 'veggies', name: 'Gemüsebeet anlegen', cost: 2, say: 'Karotten und Salat – frisch aus dem eigenen Garten!' },
        { id: 'hut', name: 'Gartenhütte bauen', cost: 2, say: 'Hier kommen alle Werkzeuge rein. Ordnung muss sein!' },
        { id: 'roses', name: 'Rosenbogen am Eingang', cost: 2, say: 'Der Hauptgarten ist fertig! 💚 Aber vor dem Haus wartet schon der Vorgarten auf uns …' },
      ],
      scene: [
        { e: '🏡', x: 50, y: 9, s: 17 },
        { task: 'path', kind: 'house-path', x: 50, y: 58, w: 12, h: 76 },
        { task: 'weeds', before: true, e: '🌿', x: 22, y: 28, s: 8 },
        { task: 'weeds', before: true, e: '🥀', x: 70, y: 22, s: 7 },
        { task: 'weeds', before: true, e: '🍂', x: 48, y: 46, s: 7 },
        { task: 'weeds', before: true, e: '🌿', x: 82, y: 50, s: 9 },
        { task: 'weeds', before: true, e: '🌾', x: 14, y: 62, s: 8 },
        { task: 'weeds', before: true, e: '🥀', x: 60, y: 76, s: 7 },
        { task: 'weeds', before: true, e: '🍂', x: 30, y: 88, s: 7 },
        { task: 'weeds', before: true, e: '🌾', x: 88, y: 84, s: 8 },
        { task: 'fountain', e: '⛲', x: 50, y: 50, s: 17 },
        { task: 'flowers', e: '🌷', x: 18, y: 32, s: 7 },
        { task: 'flowers', e: '🌻', x: 26, y: 30, s: 8 },
        { task: 'flowers', e: '🌷', x: 34, y: 33, s: 7 },
        { task: 'flowers', e: '🌼', x: 22, y: 39, s: 6 },
        { task: 'flowers', e: '🌸', x: 31, y: 40, s: 6 },
        { task: 'bench', e: '🪑', x: 74, y: 33, s: 10 },
        { task: 'tree', e: '🌳', x: 17, y: 62, s: 20 },
        { task: 'tree', e: '🍎', x: 27, y: 70, s: 5 },
        { task: 'pond', kind: 'pond', x: 78, y: 65, w: 32, h: 16 },
        { task: 'pond', e: '🦆', x: 80, y: 63, s: 7 },
        { task: 'birds', e: '🐦', x: 88, y: 18, s: 7 },
        { task: 'birds', e: '🪺', x: 92, y: 26, s: 6 },
        { task: 'lanterns', e: '🏮', x: 37, y: 74, s: 6 },
        { task: 'lanterns', e: '🏮', x: 63, y: 74, s: 6 },
        { task: 'lanterns', e: '🏮', x: 37, y: 24, s: 6 },
        { task: 'lanterns', e: '🏮', x: 63, y: 24, s: 6 },
        { task: 'veggies', e: '🥕', x: 12, y: 88, s: 7 },
        { task: 'veggies', e: '🥬', x: 20, y: 90, s: 7 },
        { task: 'veggies', e: '🥕', x: 28, y: 88, s: 7 },
        { task: 'hut', e: '🛖', x: 84, y: 88, s: 15 },
        { task: 'roses', e: '🌹', x: 42, y: 94, s: 6 },
        { task: 'roses', e: '💐', x: 50, y: 92, s: 8 },
        { task: 'roses', e: '🌹', x: 58, y: 94, s: 6 },
        { buy: 'x_chicken', e: '🐓', x: 66, y: 89, s: 8 },
        { buy: 'x_chicken', e: '🐣', x: 72, y: 93, s: 5 },
        { buy: 'x_cherry', e: '🌳', x: 88, y: 43, s: 12 },
        { buy: 'x_cherry', e: '🍒', x: 92, y: 47, s: 5 },
        { buy: 'x_goat', e: '🐐', x: 34, y: 57, s: 8 },
        { buy: 'x_flamingo', e: '🦩', x: 62, y: 56, s: 8 },
        { buy: 'x_cow', e: '🐄', x: 9, y: 45, s: 10 },
        { buy: 'x_pig', e: '🐖', x: 72, y: 46, s: 8 },
      ],
    },
    {
      id: 'front', name: 'Vorgarten', full: 'Der Vorgarten', bg: 'bg-front',
      intro: 'Willkommen im Vorgarten! Hier sehen alle Nachbarn hin – machen wir ihn richtig schön.',
      tasks: [
        { id: 'f_leaves', name: 'Laub rechen', cost: 1, say: 'So viel Laub! Aber jetzt ist alles sauber.' },
        { id: 'f_sun', name: 'Sonnenblumen am Haus', cost: 1, say: 'Die Sonnenblumen grüßen jeden, der vorbeikommt.' },
        { id: 'f_hedge', name: 'Hecke pflanzen', cost: 2, say: 'Eine schöne grüne Hecke – das gibt Ruhe und Schatten.' },
        { id: 'f_mail', name: 'Briefkasten aufstellen', cost: 1, say: 'Hoffentlich kommt bald Post von den Enkeln!' },
        { id: 'f_lavender', name: 'Lavendel pflanzen', cost: 1, say: 'Riech mal – Lavendel duftet einfach herrlich.' },
        { id: 'f_bird', name: 'Vogeltränke aufstellen', cost: 1, say: 'Die Tauben haben sie sofort entdeckt.' },
        { id: 'f_hog', name: 'Igel-Unterschlupf bauen', cost: 1, say: 'Ein kleiner Igel ist schon eingezogen. Wie süß!' },
        { id: 'f_bike', name: 'Fahrrad hinstellen', cost: 1, say: 'Morgen machen wir eine Radtour!' },
        { id: 'f_pumpkin', name: 'Kürbisse am Eingang', cost: 2, say: 'Kürbisse vor der Tür – so gemütlich!' },
        { id: 'f_sign', name: 'Willkommensschild', cost: 2, say: 'Der Vorgarten ist fertig! Jetzt gehen wir ins Gewächshaus …' },
      ],
      scene: [
        { e: '🏠', x: 50, y: 13, s: 24 },
        { kind: 'house-path', x: 50, y: 62, w: 14, h: 52 },
        { kind: 'sidewalk', x: 50, y: 95, w: 100, h: 10 },
        { task: 'f_leaves', before: true, e: '🍂', x: 18, y: 40, s: 7 },
        { task: 'f_leaves', before: true, e: '🍁', x: 70, y: 35, s: 7 },
        { task: 'f_leaves', before: true, e: '🍂', x: 40, y: 70, s: 7 },
        { task: 'f_leaves', before: true, e: '🍁', x: 82, y: 62, s: 7 },
        { task: 'f_leaves', before: true, e: '🍂', x: 25, y: 84, s: 7 },
        { task: 'f_leaves', before: true, e: '🍁', x: 60, y: 52, s: 6 },
        { task: 'f_sun', e: '🌻', x: 22, y: 22, s: 7 },
        { task: 'f_sun', e: '🌻', x: 30, y: 20, s: 7 },
        { task: 'f_sun', e: '🌻', x: 70, y: 20, s: 7 },
        { task: 'f_sun', e: '🌻', x: 78, y: 22, s: 7 },
        { task: 'f_hedge', e: '🌲', x: 7, y: 32, s: 12 },
        { task: 'f_hedge', e: '🌲', x: 7, y: 52, s: 12 },
        { task: 'f_hedge', e: '🌲', x: 7, y: 72, s: 12 },
        { task: 'f_hedge', e: '🌲', x: 93, y: 32, s: 12 },
        { task: 'f_hedge', e: '🌲', x: 93, y: 52, s: 12 },
        { task: 'f_hedge', e: '🌲', x: 93, y: 72, s: 12 },
        { task: 'f_mail', e: '📫', x: 66, y: 84, s: 9 },
        { task: 'f_lavender', e: '🪻', x: 24, y: 50, s: 7 },
        { task: 'f_lavender', e: '🪻', x: 31, y: 54, s: 7 },
        { task: 'f_lavender', e: '🪻', x: 38, y: 50, s: 7 },
        { task: 'f_bird', e: '🕊️', x: 74, y: 46, s: 9 },
        { task: 'f_hog', e: '🪵', x: 79, y: 74, s: 8 },
        { task: 'f_hog', e: '🦔', x: 86, y: 76, s: 6 },
        { task: 'f_bike', e: '🚲', x: 24, y: 72, s: 11 },
        { task: 'f_pumpkin', e: '🎃', x: 42, y: 30, s: 6 },
        { task: 'f_pumpkin', e: '🎃', x: 58, y: 30, s: 6 },
        { task: 'f_sign', e: '🪧', x: 36, y: 86, s: 9 },
        { buy: 'x_rabbit', e: '🐇', x: 61, y: 67, s: 7 },
        { buy: 'x_horse', e: '🐎', x: 19, y: 38, s: 11 },
        { buy: 'x_umbrella', e: '⛱️', x: 15, y: 61, s: 10 },
      ],
    },
    {
      id: 'glass', name: 'Gewächshaus', full: 'Das Gewächshaus', bg: 'bg-glass',
      intro: 'Das alte Gewächshaus! Hier wachsen bald Tomaten, Erdbeeren und Kräuter.',
      tasks: [
        { id: 'g_web', name: 'Spinnweben entfernen', cost: 1, say: 'Puh, die Spinnen sind ausgezogen. Jetzt kommt wieder Licht rein!' },
        { id: 'g_pots', name: 'Pflanztöpfe aufstellen', cost: 1, say: 'Die Töpfe stehen bereit für neue Pflanzen.' },
        { id: 'g_tomato', name: 'Tomaten pflanzen', cost: 2, say: 'Bald gibt es frischen Tomatensalat!' },
        { id: 'g_berry', name: 'Erdbeeren setzen', cost: 1, say: 'Erdbeeren! Eine für dich, eine für mich …' },
        { id: 'g_herbs', name: 'Kräuterbeet anlegen', cost: 1, say: 'Petersilie, Schnittlauch, Basilikum – alles da.' },
        { id: 'g_cactus', name: 'Kakteen umtopfen', cost: 1, say: 'Vorsicht, die pieksen!' },
        { id: 'g_bucket', name: 'Wassereimer bereitstellen', cost: 1, say: 'Gießen nicht vergessen!' },
        { id: 'g_pepper', name: 'Paprika ziehen', cost: 2, say: 'Grüne Paprika – knackig und gesund.' },
        { id: 'g_orchid', name: 'Hibiskus pflegen', cost: 2, say: 'Schau, wie die Blüten leuchten!' },
        { id: 'g_bees', name: 'Bienenstock für Team Sum-Sum', cost: 2, say: 'Team Sum-Sum ist eingezogen – sum, sum! 🐝 Das Gewächshaus ist fertig! Zum Schluss machen wir es uns im Wintergarten gemütlich …' },
      ],
      scene: [
        { task: 'g_web', before: true, e: '🕸️', x: 10, y: 10, s: 10 },
        { task: 'g_web', before: true, e: '🕸️', x: 90, y: 12, s: 10 },
        { task: 'g_web', before: true, e: '🕸️', x: 50, y: 8, s: 9 },
        { task: 'g_web', before: true, e: '🕸️', x: 15, y: 56, s: 9 },
        { task: 'g_web', before: true, e: '🕸️', x: 86, y: 50, s: 9 },
        { task: 'g_pots', e: '🪴', x: 20, y: 82, s: 10 },
        { task: 'g_pots', e: '🪴', x: 50, y: 84, s: 10 },
        { task: 'g_pots', e: '🪴', x: 80, y: 82, s: 10 },
        { task: 'g_tomato', e: '🍅', x: 14, y: 40, s: 7 },
        { task: 'g_tomato', e: '🍅', x: 22, y: 46, s: 7 },
        { task: 'g_tomato', e: '🍅', x: 12, y: 50, s: 6 },
        { task: 'g_berry', e: '🍓', x: 40, y: 40, s: 6 },
        { task: 'g_berry', e: '🍓', x: 47, y: 45, s: 6 },
        { task: 'g_berry', e: '🍓', x: 54, y: 40, s: 6 },
        { task: 'g_herbs', e: '🌿', x: 30, y: 64, s: 7 },
        { task: 'g_herbs', e: '🌱', x: 38, y: 66, s: 7 },
        { task: 'g_herbs', e: '🌿', x: 46, y: 64, s: 7 },
        { task: 'g_cactus', e: '🌵', x: 66, y: 63, s: 9 },
        { task: 'g_cactus', e: '🌵', x: 75, y: 65, s: 7 },
        { task: 'g_bucket', e: '🪣', x: 35, y: 90, s: 7 },
        { task: 'g_pepper', e: '🫑', x: 75, y: 38, s: 7 },
        { task: 'g_pepper', e: '🫑', x: 82, y: 43, s: 6 },
        { task: 'g_orchid', e: '🌺', x: 62, y: 22, s: 7 },
        { task: 'g_orchid', e: '🌺', x: 70, y: 27, s: 6 },
        { task: 'g_bees', e: '🐝', x: 86, y: 26, s: 6 },
        { task: 'g_bees', e: '🐝', x: 91, y: 33, s: 5 },
        { buy: 'x_press', e: '🧃', x: 65, y: 91, s: 7 },
        { buy: 'x_heater', e: '♨️', x: 8, y: 88, s: 8 },
      ],
    },
    {
      id: 'winter', name: 'Wintergarten', full: 'Der Wintergarten', bg: 'bg-winter',
      intro: 'Der Wintergarten! Hier sitzen wir, wenn es draußen kalt ist. Aber erst muss das Gerümpel raus.',
      tasks: [
        { id: 'w_boxes', name: 'Gerümpel wegräumen', cost: 1, say: 'Endlich Platz! Jetzt richten wir alles schön ein.' },
        { id: 'w_lights', name: 'Lichterkette aufhängen', cost: 1, say: 'Wie das funkelt!' },
        { id: 'w_sofa', name: 'Sofa hineinstellen', cost: 2, say: 'Herrlich bequem. Hier halte ich mein Mittagsschläfchen.' },
        { id: 'w_tea', name: 'Teetisch decken', cost: 1, say: 'Eine Tasse Tee gefällig?' },
        { id: 'w_books', name: 'Bücherregal einräumen', cost: 1, say: 'Meine Lieblingsromane haben endlich einen Platz.' },
        { id: 'w_lemon', name: 'Zitronenbäumchen', cost: 2, say: 'Ein Hauch Süden mitten im Winter!' },
        { id: 'w_stove', name: 'Ofen anheizen', cost: 2, say: 'Schön warm hier drin.' },
        { id: 'w_cat', name: 'Körbchen für Kater Carlo', cost: 1, say: 'Kater Carlo hat sich sofort eingerollt. Schnurr! 🐾' },
        { id: 'w_tree', name: 'Weihnachtsbaum schmücken', cost: 2, say: 'Frohe Weihnachten! 🎄' },
        { id: 'w_photos', name: 'Familienfotos aufhängen', cost: 2, say: 'Alles ist fertig – der schönste Garten weit und breit. Danke, dass du mir geholfen hast! 💚' },
      ],
      scene: [
        { e: '🪟', x: 20, y: 18, s: 18 },
        { e: '🪟', x: 50, y: 18, s: 18 },
        { e: '🪟', x: 80, y: 18, s: 18 },
        { task: 'w_boxes', before: true, e: '📦', x: 15, y: 72, s: 10 },
        { task: 'w_boxes', before: true, e: '📦', x: 32, y: 82, s: 9 },
        { task: 'w_boxes', before: true, e: '📦', x: 70, y: 76, s: 10 },
        { task: 'w_boxes', before: true, e: '📦', x: 86, y: 86, s: 9 },
        { task: 'w_boxes', before: true, e: '🧺', x: 52, y: 70, s: 8 },
        ...[10, 20, 30, 40, 50, 60, 70, 80, 90].map((x, i) => ({ task: 'w_lights', e: '✨', x, y: i % 2 ? 6 : 4, s: 5 })),
        { task: 'w_sofa', e: '🛋️', x: 32, y: 74, s: 22 },
        { task: 'w_tea', e: '☕', x: 55, y: 80, s: 6 },
        { task: 'w_tea', e: '🫖', x: 62, y: 79, s: 7 },
        { task: 'w_books', e: '📚', x: 9, y: 52, s: 12 },
        { task: 'w_lemon', e: '🪴', x: 86, y: 68, s: 13 },
        { task: 'w_lemon', e: '🍋', x: 83, y: 57, s: 5 },
        { task: 'w_lemon', e: '🍋', x: 89, y: 60, s: 5 },
        { task: 'w_stove', e: '🔥', x: 68, y: 56, s: 10 },
        { task: 'w_cat', e: '🐈', x: 46, y: 90, s: 10 },
        { task: 'w_tree', e: '🎄', x: 26, y: 46, s: 18 },
        { task: 'w_photos', e: '🖼️', x: 52, y: 38, s: 8 },
        { task: 'w_photos', e: '🖼️', x: 63, y: 36, s: 7 },
        { buy: 'x_piano', e: '🎹', x: 90, y: 44, s: 10 },
      ],
    },
  ];
  const TASK_BY_ID = Object.fromEntries(AREAS.flatMap((a) => a.tasks).map((t) => [t.id, t]));

  // Tiere, die beim Antippen einen Laut machen
  const CRITTERS = { '🦆': 'quack', '🐦': 'tweet', '🐓': 'cluck', '🐣': 'peep', '🐐': 'bleat', '🐄': 'moo', '🐈': 'meow',
    '🦩': 'honk', '🐇': 'squeak', '🦔': 'sniff', '🐝': 'buzz', '🕊️': 'coo', '🐖': 'oink', '🐎': 'neigh' };
  const gardenEl = $('#garden');
  const sceneEls = [];
  const areaDone = (a) => a.tasks.every((t) => save.done.includes(t.id));
  // Aktueller Bereich = erster nicht fertiger (oder der letzte)
  const currentArea = () => { const i = AREAS.findIndex((a) => !areaDone(a)); return i < 0 ? AREAS.length - 1 : i; };
  let viewArea = currentArea();

  function buildGarden() {
    const area = AREAS[viewArea];
    gardenEl.className = 'garden ' + area.bg;
    gardenEl.innerHTML = '';
    sceneEls.length = 0;
    for (const it of area.scene) {
      const el = document.createElement('div');
      el.className = 'item' + (it.kind ? ' ' + it.kind : '');
      el.style.left = it.x + '%';
      el.style.top = it.y + '%';
      if (it.kind) { el.style.width = it.w + '%'; el.style.height = it.h + '%'; }
      else { el.style.fontSize = it.s + 'cqw'; el.textContent = it.e; }
      const snd = CRITTERS[it.e];
      if (snd) {
        el.classList.add('critter');
        el.addEventListener('click', () => {
          if (el.classList.contains('ghost')) return;
          window.Sound && Sound.play(snd);
          el.classList.remove('boing'); void el.offsetWidth; el.classList.add('boing');
        });
      }
      gardenEl.appendChild(el);
      sceneEls.push({ it, el });
    }
    refreshGarden(null);
    if (typeof renderLeo === 'function') renderLeo();
  }

  function refreshGarden(justDone) {
    const done = new Set(save.done);
    for (const { it, el } of sceneEls) {
      if (it.buy) { el.style.display = save.owned.includes(it.buy) ? '' : 'none'; continue; }
      if (!it.task) continue;
      const isDone = done.has(it.task);
      if (it.before) el.classList.toggle('gone', isDone);
      else {
        el.classList.toggle('ghost', !isDone);
        if (justDone === it.task) { el.classList.remove('appear'); void el.offsetWidth; el.classList.add('appear'); }
      }
    }
    const tasks = AREAS[viewArea].tasks;
    const p = tasks.filter((t) => done.has(t.id)).length / tasks.length;
    gardenEl.style.filter = `saturate(${0.45 + 0.55 * p}) brightness(${0.9 + 0.1 * p})`;
    if (justDone) sparkles();
    if (typeof markRipe === 'function') markRipe();
  }

  function sparkles() {
    for (let i = 0; i < 10; i++) {
      const s = document.createElement('div');
      s.className = 'sparkle';
      s.textContent = Math.random() < 0.5 ? '✨' : '⭐';
      s.style.left = 10 + Math.random() * 80 + '%';
      s.style.top = 10 + Math.random() * 80 + '%';
      s.style.animationDelay = Math.random() * 0.4 + 's';
      gardenEl.appendChild(s);
      setTimeout(() => s.remove(), 1600);
    }
  }

  function renderGardenUI(message) {
    updateWallet();
    $('#play-btn').textContent = '▶ Level ' + save.level;
    const cur = currentArea();
    const area = AREAS[viewArea];
    $('#area-name').textContent = `${area.name} (${viewArea + 1}/${AREAS.length})`;
    $('#area-prev').disabled = viewArea === 0;
    $('#area-next').disabled = viewArea >= cur;
    $('#area-next').textContent = viewArea >= cur && viewArea < AREAS.length - 1 ? '🔒' : '▶';
    const done = new Set(save.done);
    const open = area.tasks.filter((t) => !done.has(t.id)).slice(0, 3);
    const box = $('#tasks');
    box.innerHTML = '';
    if (!open.length) {
      const next = AREAS[viewArea + 1];
      if (next) {
        const row = document.createElement('div');
        row.className = 'task alldone';
        const b = document.createElement('button');
        b.textContent = `Weiter zum ${next.name} ▶`;
        b.onclick = () => showArea(viewArea + 1);
        row.appendChild(b);
        box.appendChild(row);
      } else {
        box.innerHTML = '<div class="task alldone">🎉 Alle Bereiche sind fertig! Spiel weiter für Punkte und Spaß.</div>';
      }
    }
    for (const t of open) {
      const row = document.createElement('div');
      row.className = 'task';
      row.innerHTML = `<span class="tname">${t.name}</span>`;
      const b = document.createElement('button');
      b.textContent = `${t.cost} ⭐`;
      b.disabled = save.stars < t.cost;
      b.onclick = () => doTask(t);
      row.appendChild(b);
      box.appendChild(row);
    }
    let msg = message;
    if (!msg) {
      const started = area.tasks.some((t) => done.has(t.id));
      if (!open.length) msg = viewArea < AREAS.length - 1 ? `${area.full} ist fertig. Schau dir den nächsten Bereich an!` : 'Alles ist wunderschön geworden. Lust auf noch ein Level?';
      else if (!started) msg = area.intro;
      else if (save.stars < open[0].cost) msg = 'Wir brauchen mehr Sterne. Spiel das nächste Level!';
      else msg = `Wir haben genug Sterne für „${open[0].name}“. Legen wir los?`;
    }
    $('#bubble').textContent = msg;
  }

  function showArea(i) {
    viewArea = Math.max(0, Math.min(i, currentArea()));
    buildGarden();
    renderGardenUI();
  }
  $('#area-prev').onclick = () => showArea(viewArea - 1);
  $('#area-next').onclick = () => showArea(viewArea + 1);

  function doTask(t) {
    if (save.stars < t.cost || save.done.includes(t.id)) return;
    save.stars -= t.cost;
    save.done.push(t.id);
    persist();
    refreshGarden(t.id);
    window.Sound && Sound.play('sparkle');
    renderGardenUI(TASK_BY_ID[t.id].say);
    fillOrders();
    checkAlbum();
    if (t.id === 'bench' || t.id === 'w_sofa') renderLeo();
    const sc = $('#star-count'); sc.classList.remove('bump'); void sc.offsetWidth; sc.classList.add('bump');
  }

  /* ================= Level ================= */
  function makeLevel(n) {
    const rnd = mulberry32(n * 7919 + 13);
    const colors = n <= 6 ? 5 : 6;
    const boxes = n >= 4 ? Math.min(16, 2 + n) : 0;
    const goalCount = n < 3 ? 1 : n < 8 ? 2 : 3;
    const pool = [...Array(colors).keys()];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const goals = [];
    if (boxes) goals.push({ type: 'box', need: boxes });
    while (goals.length < goalCount) {
      goals.push({ type: pool.pop(), need: Math.min(30, Math.round(8 + n * 0.9 + rnd() * 3)) });
    }
    const moves = Math.max(18, 14 + goalCount * 6 + (boxes ? 5 : 0) - Math.floor(n / 10));
    return { n, colors, boxes, boxHp2: n >= 12, goals, moves };
  }

  /* ================= Spielzustand ================= */
  const boardEl = $('#board');
  let L = null, grid = [], moves = 0, score = 0, goals = [];
  let busy = false, over = true, extraUsed = false, movesUsed = 0;
  let hintTimer = null, selected = null;

  const colorAt = (r, c) => {
    const t = inside(r, c) && grid[r][c];
    return t && typeof t.t === 'number' && t.t >= 0 ? t.t : -9;
  };
  const randColor = () => Math.floor(Math.random() * L.colors);

  function newTile(t, s = null, hp = 1) {
    const tile = { t, s, hp, el: document.createElement('div') };
    tile.el.appendChild(document.createElement('i'));
    updateEl(tile);
    boardEl.appendChild(tile.el);
    return tile;
  }
  function updateEl(tile) {
    const el = tile.el;
    el.className = 'tile' + (tile.t === 'box' ? ' box hp' + tile.hp : '') + (tile.s ? ' sp-' + tile.s : '');
    el.dataset.c = typeof tile.t === 'number' ? tile.t : 'x';
    el.firstChild.textContent = tile.t === 'box' ? BOX : tile.s === 'rainbow' ? '🌈' : TILES[tile.t];
  }
  function place(tile, r, c) { tile.el.style.transform = `translate(${c * 100}%, ${r * 100}%)`; }
  function popEl(el) { el.classList.add('pop'); setTimeout(() => el.remove(), 280); }

  function startLevel(n) {
    L = makeLevel(n);
    moves = L.moves + (has('u_clover') ? 2 : 0); score = 0; movesUsed = 0; extraUsed = false;
    goals = L.goals.map((g) => ({ type: g.type, left: g.need }));
    buildBoard();
    if (has('u_bomb')) {
      const cand = grid.flat().filter((t) => typeof t.t === 'number' && t.t >= 0);
      const t = cand[Math.floor(Math.random() * cand.length)];
      t.s = 'bomb'; updateEl(t);
    }
    showScreen('game');
    updateHUD();
    over = false; busy = true;
    showModal(`<h2>Level ${n}</h2><p>Sammle in <b>${moves} Zügen</b>${has('u_clover') ? ' (inkl. 🍀 +2)' : ''}:</p><div class="goals">${goalsHTML()}</div>`,
      [{ label: 'Los geht’s!', cls: 'primary', fn: () => { busy = false; scheduleHint(); } }]);
  }

  function buildBoard() {
    boardEl.innerHTML = '';
    let tries = 0;
    do {
      grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
      for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
        let t;
        do { t = randColor(); } while (
          (c >= 2 && colorAt(r, c - 1) === t && colorAt(r, c - 2) === t) ||
          (r >= 2 && colorAt(r - 1, c) === t && colorAt(r - 2, c) === t));
        grid[r][c] = { t, s: null, hp: 1 };
      }
      let placed = 0;
      while (placed < L.boxes) {
        const r = 3 + Math.floor(Math.random() * (SIZE - 3)), c = Math.floor(Math.random() * SIZE);
        if (grid[r][c].t === 'box') continue;
        grid[r][c] = { t: 'box', s: null, hp: L.boxHp2 && Math.random() < 0.4 ? 2 : 1 };
        placed++;
      }
    } while ((findGroups().length || !findMove()) && ++tries < 200);
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      const g = grid[r][c];
      const tile = newTile(g.t, null, g.hp);
      grid[r][c] = tile;
      place(tile, r, c);
    }
  }

  /* ================= Treffer finden ================= */
  function findGroups() {
    const runs = [];
    for (let r = 0; r < SIZE; r++) {
      let c = 0;
      while (c < SIZE) {
        const k = colorAt(r, c); let e = c + 1;
        while (k >= 0 && e < SIZE && colorAt(r, e) === k) e++;
        if (k >= 0 && e - c >= 3) runs.push({ dir: 'h', cells: Array.from({ length: e - c }, (_, i) => key(r, c + i)) });
        c = e;
      }
    }
    for (let c = 0; c < SIZE; c++) {
      let r = 0;
      while (r < SIZE) {
        const k = colorAt(r, c); let e = r + 1;
        while (k >= 0 && e < SIZE && colorAt(e, c) === k) e++;
        if (k >= 0 && e - r >= 3) runs.push({ dir: 'v', cells: Array.from({ length: e - r }, (_, i) => key(r + i, c)) });
        r = e;
      }
    }
    let groups = [];
    for (const run of runs) {
      const g = { cells: new Set(run.cells), runs: [run] };
      const rest = [];
      for (const o of groups) {
        if (run.cells.some((k) => o.cells.has(k))) { o.cells.forEach((k) => g.cells.add(k)); g.runs.push(...o.runs); }
        else rest.push(o);
      }
      rest.push(g);
      groups = rest;
    }
    return groups;
  }

  function pickCreate(g, prefer) {
    const maxLen = Math.max(...g.runs.map((r) => r.cells.length));
    const hasH = g.runs.some((r) => r.dir === 'h'), hasV = g.runs.some((r) => r.dir === 'v');
    let sp = null;
    if (maxLen >= 5) sp = 'rainbow';
    else if (hasH && hasV) sp = 'bomb';
    else if (maxLen === 4) sp = g.runs[0].dir === 'h' ? 'v' : 'h';
    if (!sp) return null;
    const cand = [...g.cells].filter((k) => { const [r, c] = unkey(k); return !grid[r][c].s; });
    if (!cand.length) return null;
    let pos = prefer ? prefer.find((p) => cand.includes(p)) : null;
    if (!pos && sp === 'bomb') {
      const hCells = new Set(g.runs.filter((r) => r.dir === 'h').flatMap((r) => r.cells));
      pos = g.runs.filter((r) => r.dir === 'v').flatMap((r) => r.cells).find((k) => hCells.has(k) && cand.includes(k));
    }
    if (!pos) {
      const run = g.runs.reduce((a, b) => (b.cells.length > a.cells.length ? b : a));
      const mid = run.cells[Math.floor(run.cells.length / 2)];
      pos = cand.includes(mid) ? mid : cand[0];
    }
    const [r, c] = unkey(pos);
    return { r, c, s: sp };
  }

  function findMove() {
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      for (const [dr, dc] of [[0, 1], [1, 0]]) {
        const r2 = r + dr, c2 = c + dc;
        if (!inside(r2, c2)) continue;
        const a = grid[r][c], b = grid[r2][c2];
        if (!a || !b || a.t === 'box' || b.t === 'box') continue;
        if (a.s === 'rainbow' || b.s === 'rainbow' || (a.s && b.s)) return [r, c, r2, c2];
        grid[r][c] = b; grid[r2][c2] = a;
        const ok = findGroups().length > 0;
        grid[r][c] = a; grid[r2][c2] = b;
        if (ok) return [r, c, r2, c2];
      }
    }
    return null;
  }

  /* ================= Abräumen ================= */
  function effectCells(tile, r, c) {
    const out = [];
    if (tile.s === 'h') for (let i = 0; i < SIZE; i++) out.push(key(r, i));
    else if (tile.s === 'v') for (let i = 0; i < SIZE; i++) out.push(key(i, c));
    else if (tile.s === 'bomb') {
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
        if (Math.abs(dr) + Math.abs(dc) <= 3 && inside(r + dr, c + dc)) out.push(key(r + dr, c + dc));
      }
    } else if (tile.s === 'rainbow') {
      const count = {};
      for (let rr = 0; rr < SIZE; rr++) for (let cc = 0; cc < SIZE; cc++) {
        const k = colorAt(rr, cc); if (k >= 0) count[k] = (count[k] || 0) + 1;
      }
      const best = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
      for (let rr = 0; rr < SIZE; rr++) for (let cc = 0; cc < SIZE; cc++) {
        if (colorAt(rr, cc) === Number(best)) out.push(key(rr, cc));
      }
    }
    return out;
  }

  function showEffect(tile, r, c) {
    const fx = document.createElement('div');
    if (tile.s === 'h') { fx.className = 'beam'; Object.assign(fx.style, { left: 0, right: 0, top: r * 12.5 + 2 + '%', height: '8.5%' }); }
    else if (tile.s === 'v') { fx.className = 'beam v'; Object.assign(fx.style, { top: 0, bottom: 0, left: c * 12.5 + 2 + '%', width: '8.5%' }); }
    else if (tile.s === 'bomb') { fx.className = 'blast'; Object.assign(fx.style, { left: (c - 2) * 12.5 + '%', top: (r - 2) * 12.5 + '%', width: '62.5%', height: '62.5%' }); }
    else fx.className = 'flash';
    boardEl.appendChild(fx);
    setTimeout(() => fx.remove(), 500);
  }

  function collect(t) {
    for (const g of goals) if (g.type === t && g.left > 0) { g.left--; break; }
    if (t === 'box') questAdd('box'); else if (typeof t === 'number' && t >= 0) questAdd('color', t);
  }

  async function clearCells(keys, opts = {}) {
    const protect = new Set((opts.creates || []).map((k) => key(k.r, k.c)));
    const queue = [...keys], cleared = new Set(), boxHits = new Set(), fx = [];
    while (queue.length) {
      const k = queue.shift();
      if (cleared.has(k) || protect.has(k)) continue;
      const [r, c] = unkey(k);
      const tile = inside(r, c) && grid[r][c];
      if (!tile) continue;
      if (tile.t === 'box') { boxHits.add(k); continue; }
      cleared.add(k);
      if (tile.s) { fx.push([tile, r, c]); queue.push(...effectCells(tile, r, c)); }
    }
    // Kisten neben abgeräumten Steinen bekommen Schaden
    for (const k of keys) {
      if (!cleared.has(k)) continue;
      const [r, c] = unkey(k);
      for (const [dr, dc] of DIRS) {
        const t = inside(r + dr, c + dc) && grid[r + dr][c + dc];
        if (t && t.t === 'box') boxHits.add(key(r + dr, c + dc));
      }
    }
    for (const f of fx) showEffect(...f);
    if (cleared.size || boxHits.size) window.Sound && Sound.play('pop', (opts.combo || 1) - 1);
    if (fx.some((f) => f[0].s === 'bomb' || f[0].s === 'rainbow')) window.Sound && Sound.play('blast');
    if ((opts.creates || []).length) window.Sound && Sound.play('special');
    let gained = 0;
    for (const k of cleared) {
      const [r, c] = unkey(k);
      const tile = grid[r][c];
      grid[r][c] = null;
      collect(tile.t);
      gained += tile.s ? 30 : 10;
      popEl(tile.el);
    }
    for (const k of boxHits) {
      const [r, c] = unkey(k);
      const tile = grid[r][c];
      if (!tile) continue;
      tile.hp--;
      if (tile.hp <= 0) { grid[r][c] = null; collect('box'); gained += 40; popEl(tile.el); }
      else { updateEl(tile); tile.el.classList.add('hit'); }
    }
    for (const cr of opts.creates || []) {
      const tile = grid[cr.r][cr.c];
      if (tile && tile.t !== 'box') {
        tile.s = cr.s;
        if (cr.s === 'rainbow') tile.t = -1;
        questAdd('special');
        updateEl(tile);
        tile.el.classList.add('born');
      }
    }
    score += gained * (opts.combo || 1);
    updateHUD();
    if (cleared.size || boxHits.size) await sleep(270);
  }

  async function collapse() {
    const fresh = [];
    for (let c = 0; c < SIZE; c++) {
      let w = SIZE - 1;
      for (let r = SIZE - 1; r >= 0; r--) {
        const t = grid[r][c];
        if (t) { if (w !== r) { grid[w][c] = t; grid[r][c] = null; } w--; }
      }
      const empties = w + 1;
      for (let r = w; r >= 0; r--) {
        const t = newTile(randColor());
        grid[r][c] = t;
        fresh.push([t, r - empties, c]);
      }
    }
    for (const [t, from, c] of fresh) { t.el.style.transition = 'none'; place(t, from, c); }
    void boardEl.offsetWidth;
    for (const [t] of fresh) t.el.style.transition = '';
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      const t = grid[r][c];
      if (t) { t.el.classList.remove('born', 'hit'); place(t, r, c); }
    }
    await sleep(fresh.length ? 240 : 40);
  }

  async function resolve(prefer) {
    let combo = 1;
    for (;;) {
      const groups = findGroups();
      if (!groups.length) break;
      const keys = new Set(), creates = [];
      for (const g of groups) {
        g.cells.forEach((k) => keys.add(k));
        const cr = pickCreate(g, prefer);
        if (cr) creates.push(cr);
      }
      if (combo >= 3) showCombo(combo);
      await clearCells(keys, { creates, combo });
      await collapse();
      prefer = null;
      combo++;
    }
  }

  function showCombo(n) {
    const words = ['', '', '', 'Super!', 'Toll!', 'Fantastisch!', 'Unglaublich!'];
    const el = document.createElement('div');
    el.className = 'combo';
    el.textContent = words[Math.min(n, words.length - 1)];
    boardEl.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  async function rainbowSwap(rr, rc, other) {
    const rainbow = grid[rr][rc];
    const keys = [];
    if (other.s === 'rainbow') {
      for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) keys.push(key(r, c));
      rainbow.s = null; other.s = null;
    } else {
      const color = other.t;
      for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] && grid[r][c].t === color) keys.push(key(r, c));
      }
      if (other.s) {
        for (const k of keys) {
          const [r, c] = unkey(k); const t = grid[r][c];
          if (!t.s) { t.s = other.s === 'bomb' ? 'bomb' : Math.random() < 0.5 ? 'h' : 'v'; updateEl(t); t.el.classList.add('born'); }
        }
        await sleep(400);
      }
      rainbow.s = null;
      keys.push(key(rr, rc));
    }
    showEffect({ s: 'rainbow' });
    await clearCells(keys);
  }

  /* ================= Züge ================= */
  async function trySwap(r1, c1, r2, c2) {
    if (busy || over || !inside(r2, c2)) return;
    const a = grid[r1][c1], b = grid[r2][c2];
    if (!a || !b || a.t === 'box' || b.t === 'box') return;
    busy = true; clearHint(); setSelected(null);
    window.Sound && Sound.play('swap');
    grid[r1][c1] = b; grid[r2][c2] = a;
    place(a, r2, c2); place(b, r1, c1);
    await sleep(190);
    if (a.s === 'rainbow' || b.s === 'rainbow') {
      useMove();
      if (a.s === 'rainbow') await rainbowSwap(r2, c2, b); else await rainbowSwap(r1, c1, a);
      await collapse(); await resolve(null);
    } else if (a.s && b.s) {
      useMove();
      await clearCells([key(r2, c2), key(r1, c1)]);
      await collapse(); await resolve(null);
    } else if (findGroups().length) {
      useMove();
      await resolve([key(r2, c2), key(r1, c1)]);
    } else {
      grid[r1][c1] = a; grid[r2][c2] = b;
      place(a, r1, c1); place(b, r2, c2);
      window.Sound && Sound.play('nope');
      await sleep(190);
      busy = false; scheduleHint();
      return;
    }
    await afterTurn();
  }

  function useMove() { moves--; movesUsed++; updateHUD(); }

  async function afterTurn() {
    persist();
    if (goals.every((g) => g.left <= 0)) return win();
    if (moves <= 0) return lose();
    if (!findMove()) await reshuffle();
    busy = false; scheduleHint();
  }

  async function reshuffle() {
    const cells = [];
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (grid[r][c].t !== 'box') cells.push([r, c]);
    const tiles = cells.map(([r, c]) => grid[r][c]);
    for (let tries = 0; tries < 300; tries++) {
      for (let i = tiles.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
      cells.forEach(([r, c], i) => { grid[r][c] = tiles[i]; });
      if (!findGroups().length && findMove()) break;
      if (tries > 150) tiles.forEach((t) => { if (!t.s) { t.t = randColor(); updateEl(t); } });
    }
    showMessage('Neu gemischt!');
    cells.forEach(([r, c]) => place(grid[r][c], r, c));
    await sleep(400);
    if (findGroups().length) await resolve(null);
  }

  function showMessage(text) {
    const el = document.createElement('div');
    el.className = 'combo'; el.textContent = text;
    boardEl.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  /* ================= Ende ================= */
  async function win() {
    over = true; clearHint();
    window.Sound && Sound.play('win');
    const bonus = moves * 100;
    score += bonus; updateHUD();
    await sleep(350);
    save.level = L.n + 1;
    save.stars += 1;
    save.coins += 15;
    if (L.n >= 20) photo('level20');
    const gain = Math.min(100, Math.round(score / 50) * 10); // höchstens 100 ✨ pro Level
    save.points += gain;
    questAdd('win');
    persist();
    showModal(`<h2>Geschafft! 🎉</h2><div class="big">⭐</div><p>+1 Stern für den Garten · +15 🪙<br>Punkte: <b>${score}</b>${bonus ? ` (inkl. ${bonus} Bonus für übrige Züge)` : ''}<br><b>+${gain} ✨</b> für dein Konto – damit kannst du die Ernte beschleunigen.</p>`,
      [{ label: 'Zum Garten', cls: 'gold', fn: goGarden },
       { label: `Weiter mit Level ${save.level}`, cls: 'primary', fn: () => startLevel(save.level) }]);
  }

  function lose() {
    over = true; clearHint();
    window.Sound && Sound.play('lose');
    const btns = [];
    if (!extraUsed) btns.push({ label: '+5 Züge (einmal pro Level)', cls: 'gold', fn: () => { extraUsed = true; moves += 5; over = false; busy = false; updateHUD(); scheduleHint(); } });
    btns.push({ label: 'Nochmal versuchen', cls: 'primary', fn: () => startLevel(L.n) });
    btns.push({ label: 'Zum Garten', fn: goGarden });
    showModal(`<h2>Keine Züge mehr 😕</h2><p>Es fehlt noch:</p><div class="goals">${goalsHTML(true)}</div>`, btns);
  }

  /* ================= Anzeige ================= */
  function goalsHTML(onlyOpen) {
    return goals.filter((g) => !onlyOpen || g.left > 0).map((g) => {
      const e = g.type === 'box' ? BOX : TILES[g.type];
      return `<div class="goal${g.left <= 0 ? ' done' : ''}"><span class="ge">${e}</span><span class="gn">${g.left <= 0 ? '✓' : g.left}</span></div>`;
    }).join('');
  }
  function updateHUD() {
    $('#hud-level').textContent = 'Level ' + L.n;
    $('#goals').innerHTML = goalsHTML();
    $('#moves').textContent = Math.max(0, moves);
    $('.moves').classList.toggle('low', moves <= 5);
    $('#score').textContent = score;
  }

  function showModal(html, buttons) {
    const card = $('#modal-card');
    card.innerHTML = html + '<div class="btns"></div>';
    const wrap = card.querySelector('.btns');
    for (const b of buttons) {
      const el = document.createElement('button');
      el.textContent = b.label;
      if (b.cls) el.className = b.cls;
      el.onclick = () => { $('#modal').classList.add('hidden'); b.fn && b.fn(); };
      wrap.appendChild(el);
    }
    $('#modal').classList.remove('hidden');
  }

  let activeScreen = 'garden';
  function showScreen(name) {
    activeScreen = name;
    for (const n of ['garden', 'game', 'market', 'run', 'help']) $('#' + n + '-screen').classList.toggle('active', name === n);
    window.scrollTo(0, 0);
  }
  function goGarden() {
    persist();
    over = true; clearHint();
    showScreen('garden');
    if (viewArea !== currentArea()) { viewArea = currentArea(); buildGarden(); }
    renderGardenUI();
  }

  /* ================= Hinweise & Auswahl ================= */
  function clearHint() {
    clearTimeout(hintTimer);
    boardEl.querySelectorAll('.hint').forEach((e) => e.classList.remove('hint'));
  }
  function scheduleHint() {
    clearHint();
    hintTimer = setTimeout(() => {
      if (busy || over) return;
      const m = findMove();
      if (m) { grid[m[0]][m[1]].el.classList.add('hint'); grid[m[2]][m[3]].el.classList.add('hint'); }
    }, 6000);
  }
  function setSelected(cell) {
    if (selected && grid[selected[0]][selected[1]]) grid[selected[0]][selected[1]].el.classList.remove('sel');
    selected = cell;
    if (cell && grid[cell[0]][cell[1]]) grid[cell[0]][cell[1]].el.classList.add('sel');
  }

  /* ================= Eingabe (Wischen oder Antippen) ================= */
  let start = null;
  function cellAt(e) {
    const rect = boardEl.getBoundingClientRect();
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * SIZE);
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * SIZE);
    return inside(r, c) ? [r, c] : null;
  }
  boardEl.addEventListener('pointerdown', (e) => {
    if (busy || over) return;
    const cell = cellAt(e);
    if (!cell) return;
    start = { cell, x: e.clientX, y: e.clientY };
    try { boardEl.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
  });
  boardEl.addEventListener('pointermove', (e) => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    const th = boardEl.getBoundingClientRect().width / SIZE * 0.35;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < th) return;
    const [r, c] = start.cell;
    start = null;
    if (Math.abs(dx) > Math.abs(dy)) trySwap(r, c, r, c + Math.sign(dx));
    else trySwap(r, c, r + Math.sign(dy), c);
  });
  boardEl.addEventListener('pointerup', () => {
    if (!start) return;
    const [r, c] = start.cell;
    start = null;
    if (selected && Math.abs(selected[0] - r) + Math.abs(selected[1] - c) === 1) {
      const [sr, sc] = selected;
      setSelected(null);
      trySwap(sr, sc, r, c);
    } else if (selected && selected[0] === r && selected[1] === c) setSelected(null);
    else setSelected([r, c]);
  });
  boardEl.addEventListener('pointercancel', () => { start = null; });

  /* ================= Ernte, Markt & Quests ================= */
  const ITEMS = {
    '💐': { n: 'Blumensträuße', p: 3 }, '🍎': { n: 'Äpfel', p: 4 }, '🥕': { n: 'Gemüse', p: 3 },
    '🍅': { n: 'Tomaten', p: 3 }, '🍓': { n: 'Erdbeeren', p: 5 }, '🌿': { n: 'Kräuter', p: 2 },
    '🍯': { n: 'Honig', p: 15 }, '🍋': { n: 'Zitronen', p: 6 }, '🥚': { n: 'Eier', p: 4 },
    '🍒': { n: 'Kirschen', p: 6 }, '🧀': { n: 'Ziegenkäse', p: 12 },
    '🥛': { n: 'Milch', p: 5 }, '🧃': { n: 'Apfelsaft', p: 8 },
  };
  // Was wächst: freigeschaltet durch eine Gartenaufgabe (task) oder einen Kauf im Laden (buy)
  const PRODUCERS = [
    { id: 'p_flower', task: 'flowers', item: '💐', name: 'Blumenbeet', min: 3, yield: 2 },
    { id: 'p_apple', task: 'tree', item: '🍎', name: 'Apfelbaum', min: 10, yield: 3 },
    { id: 'p_veg', task: 'veggies', item: '🥕', name: 'Gemüsebeet', min: 8, yield: 3 },
    { id: 'p_egg', buy: 'x_chicken', item: '🥚', name: 'Hühnerstall', min: 6, yield: 3 },
    { id: 'p_cherry', buy: 'x_cherry', item: '🍒', name: 'Kirschbaum', min: 10, yield: 3 },
    { id: 'p_cheese', buy: 'x_goat', item: '🧀', name: 'Ziege', min: 15, yield: 1 },
    { id: 'p_milk', buy: 'x_cow', item: '🥛', name: 'Kuh', min: 12, yield: 2 },
    { id: 'p_juice', buy: 'x_press', item: '🧃', name: 'Saftpresse', min: 15, yield: 2 },
    { id: 'p_tom', task: 'g_tomato', item: '🍅', name: 'Tomaten', min: 6, yield: 3 },
    { id: 'p_berry', task: 'g_berry', item: '🍓', name: 'Erdbeeren', min: 5, yield: 2 },
    { id: 'p_herb', task: 'g_herbs', item: '🌿', name: 'Kräuterbeet', min: 4, yield: 2 },
    { id: 'p_honey', task: 'g_bees', item: '🍯', name: 'Team Sum-Sum', min: 20, yield: 1 },
    { id: 'p_lemon', task: 'w_lemon', item: '🍋', name: 'Zitronenbäumchen', min: 12, yield: 2 },
  ];
  const SHOP = [
    { id: 'x_flamingo', e: '🦩', name: 'Flamingo-Deko', cost: 40, desc: 'Ein rosa Hingucker am Teich.' },
    { id: 'x_chicken', e: '🐓', name: 'Hühnerstall', cost: 60, desc: 'Legt alle 6 Min. 3 🥚.' },
    { id: 'u_clover', e: '🍀', name: 'Glücksklee', cost: 120, desc: '+2 Züge in jedem Level.' },
    { id: 'x_cherry', e: '🍒', name: 'Kirschbaum', cost: 120, desc: 'Alle 10 Min. 3 🍒.' },
    { id: 'u_fert', e: '🧪', name: 'Dünger', cost: 150, desc: 'Alles wächst doppelt so schnell.' },
    { id: 'u_basket', e: '🧺', name: 'Großer Erntekorb', cost: 180, desc: '+1 bei jeder Ernte.' },
    { id: 'x_goat', e: '🐐', name: 'Ziege', cost: 200, desc: 'Alle 15 Min. 1 🧀.' },
    { id: 'u_bomb', e: '💣', name: 'Startbombe', cost: 250, desc: 'Jedes Level startet mit einer Bombe.' },
    { id: 'x_pig', e: '🐖', name: 'Schweinchen', cost: 180, desc: 'Grunzt fröhlich im Hauptgarten.' },
    { id: 'x_rabbit', e: '🐇', name: 'Kaninchen', cost: 220, desc: 'Hoppelt durch den Vorgarten.' },
    { id: 'x_horse', e: '🐎', name: 'Pony', cost: 320, desc: 'Wiehert im Vorgarten.' },
    { id: 'x_umbrella', e: '⛱️', name: 'Sonnenschirm', cost: 250, desc: 'Schattiges Plätzchen im Vorgarten.' },
    { id: 'x_piano', e: '🎹', name: 'Klavier', cost: 280, desc: 'Musik im Wintergarten.' },
    { id: 'x_cow', e: '🐄', name: 'Kuh', cost: 300, desc: 'Alle 12 Min. 2 🥛.' },
    { id: 'x_press', e: '🧃', name: 'Saftpresse', cost: 350, desc: 'Im Gewächshaus: alle 15 Min. 2 🧃.' },
    { id: 'x_heater', e: '♨️', name: 'Gewächshaus-Heizung', cost: 400, desc: 'Tomaten, Erdbeeren und Kräuter wachsen 50 % schneller.' },
    { id: 'u_stand', e: '🏪', name: 'Marktstand', cost: 450, desc: 'Bestellungen bringen 25 % mehr Münzen.' },
    { id: 'u_star', e: '🌟', name: 'Sternenregen', cost: 500, desc: 'Bestellungen bringen doppelt so oft einen ⭐.' },
  ];
  const CUSTOMERS = ['Nachbarin Frau Huber', 'Herr Schmidt von nebenan', 'Bäckerei Krause', 'Café Rosengarten',
    'Enkelin Mira', 'Der Wochenmarkt', 'Frau Becker vom Chor', 'Gasthof Zur Linde', 'Familie Janssen',
    'Schwiegertochter Nicole', 'Sohn Klaus', 'Sohn Thomas', 'Ehemann Leo', 'Enkel Leo'];

  const has = (id) => save.owned.includes(id);
  const unlockedP = (p) => (p.task ? save.done.includes(p.task) : has(p.buy));
  const growMs = (p) => (p.min * 60000) / (has('u_fert') ? 2 : 1) / (has('x_heater') && ['g_tomato', 'g_berry', 'g_herbs'].includes(p.task) ? 1.5 : 1);
  function timeLeft(p) {
    if (!save.prod[p.id]) { save.prod[p.id] = Date.now(); persist(); }
    return save.prod[p.id] + growMs(p) - Date.now();
  }
  const fmtTime = (ms) => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const ripeList = () => PRODUCERS.filter((p) => unlockedP(p) && timeLeft(p) <= 0);

  function harvest(p) {
    if (timeLeft(p) > 0) return;
    const n = p.yield + (has('u_basket') ? 1 : 0);
    save.inv[p.item] = (save.inv[p.item] || 0) + n;
    save.prod[p.id] = Date.now();
    persist();
    toast(`+${n} ${p.item} geerntet`);
    window.Sound && Sound.play('harvest');
    updateWallet(); markRipe();
    if (activeScreen === 'market') renderMarket();
  }

  const speedCost = (p) => Math.max(1, Math.ceil(timeLeft(p) / 60000)) * 100;
  function speedUp(p) {
    const left = timeLeft(p);
    if (left <= 0) return;
    const cost = speedCost(p);
    if (save.points < cost) return;
    save.points -= cost;
    save.prod[p.id] = Date.now() - growMs(p);
    persist();
    toast(`⚡ ${p.name} ist sofort reif!`);
    updateWallet(); markRipe();
    if (activeScreen === 'market') renderMarket();
  }

  function toast(text) {
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1800);
  }

  /* --- Bestellungen --- */
  function makeOrder() {
    const avail = [...new Set(PRODUCERS.filter(unlockedP).map((p) => p.item))];
    if (!avail.length) return null;
    for (let i = avail.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [avail[i], avail[j]] = [avail[j], avail[i]]; }
    const k = 1 + Math.floor(Math.random() * Math.min(3, avail.length));
    const items = {};
    let value = 0;
    for (const it of avail.slice(0, k)) {
      const q = ITEMS[it].p >= 10 ? 1 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 4);
      items[it] = q; value += q * ITEMS[it].p;
    }
    return { who: CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)], items, coins: Math.round((value * 2 + 5) * (has('u_stand') ? 1.25 : 1)), star: Math.random() < (has('u_star') ? 0.5 : 0.25) };
  }
  function fillOrders() {
    let ch = false;
    while (save.orders.length < 3) { const o = makeOrder(); if (!o) break; save.orders.push(o); ch = true; }
    if (ch) persist();
  }
  const canDeliver = (o) => Object.entries(o.items).every(([it, q]) => (save.inv[it] || 0) >= q);
  function deliver(i) {
    const o = save.orders[i];
    if (!o || !canDeliver(o)) return;
    for (const [it, q] of Object.entries(o.items)) save.inv[it] -= q;
    save.coins += o.coins;
    if (o.star) save.stars += 1;
    save.orders.splice(i, 1);
    fillOrders(); persist();
    toast(`${o.who} sagt danke! +${o.coins} 🪙${o.star ? ' +1 ⭐' : ''}`);
    window.Sound && Sound.play('coin');
    updateWallet(); renderMarket();
  }

  /* --- Quests für zwischendurch --- */
  function makeQuest() {
    const r = Math.random();
    if (r < 0.4) { const need = 25 + Math.floor(Math.random() * 4) * 10; return { kind: 'color', type: Math.floor(Math.random() * 5), need, have: 0, coins: 20 + Math.floor(need / 2) }; }
    if (r < 0.6) { const need = 3 + Math.floor(Math.random() * 4); return { kind: 'special', need, have: 0, coins: need * 10 }; }
    if (r < 0.8 || save.level < 4) { const need = 2 + Math.floor(Math.random() * 2); return { kind: 'win', need, have: 0, coins: need * 20 }; }
    const need = 10 + Math.floor(Math.random() * 3) * 5; return { kind: 'box', need, have: 0, coins: need * 2 + 10 };
  }
  function questText(q) {
    if (q.kind === 'color') return `Räume ${q.need} ${TILES[q.type]} ab`;
    if (q.kind === 'special') return `Baue ${q.need} Spezialsteine (Rakete, Bombe, Regenbogen)`;
    if (q.kind === 'win') return `Gewinne ${q.need} Level`;
    return `Zerbrich ${q.need} Kisten 📦`;
  }
  function fillQuests() {
    let ch = false;
    while (save.quests.length < 2) { save.quests.push(makeQuest()); ch = true; }
    if (ch) persist();
  }
  function questAdd(kind, type, n = 1) {
    for (const q of save.quests) {
      if (q.kind === kind && (kind !== 'color' || q.type === type) && q.have < q.need) q.have = Math.min(q.need, q.have + n);
    }
  }
  function claimQuest(i) {
    const q = save.quests[i];
    if (!q || q.have < q.need) return;
    save.coins += q.coins;
    save.quests.splice(i, 1);
    fillQuests(); persist();
    toast(`Quest geschafft! +${q.coins} 🪙`);
    updateWallet(); renderMarket();
  }

  /* --- Laden & Lager --- */
  function buy(s) {
    if (has(s.id) || save.coins < s.cost) return;
    save.coins -= s.cost;
    save.owned.push(s.id);
    const p = PRODUCERS.find((x) => x.buy === s.id);
    if (p) save.prod[p.id] = Date.now();
    fillOrders(); persist();
    toast(`${s.e} ${s.name} gekauft!`);
    window.Sound && Sound.play('coin');
    updateWallet(); renderMarket();
    refreshGarden(null);
  }
  function sell(it, all) {
    const n = all ? save.inv[it] || 0 : Math.min(1, save.inv[it] || 0);
    if (!n) return;
    save.inv[it] -= n;
    save.coins += n * ITEMS[it].p;
    persist(); updateWallet(); renderMarket();
    window.Sound && Sound.play('coin');
  }

  /* --- Anzeige --- */
  let marketTab = 'harvest';
  function updateWallet() {
    for (const id of ['#coin-count', '#coin-count2']) $(id).textContent = '🪙 ' + save.coins;
    $('#points-count').textContent = '✨ ' + save.points;
    $('#star-count').textContent = '⭐ ' + save.stars;
    const ripe = ripeList().length;
    const ready = save.orders.some(canDeliver) || save.quests.some((q) => q.have >= q.need);
    const badge = $('#market-badge');
    badge.textContent = ripe ? ripe : ready ? '!' : '';
    badge.classList.toggle('hidden', !ripe && !ready);
  }

  function markRipe() {
    const ripe = new Set(ripeList().map((p) => p.task || p.buy));
    const seen = new Set();
    for (const { it, el } of sceneEls) {
      const k = it.buy || it.task;
      const p = PRODUCERS.find((x) => (x.task || x.buy) === k);
      const on = p && ripe.has(k) && !seen.has(k);
      if (p) seen.add(k);
      el.classList.toggle('ripe', !!on);
      if (on) { el.dataset.ripe = p.item; el.onclick = () => harvest(p); } else el.onclick = null;
    }
  }

  function row(html) { const d = document.createElement('div'); d.className = 'mrow'; d.innerHTML = html; return d; }
  function btn(label, fn, cls, disabled) {
    const b = document.createElement('button'); b.textContent = label; if (cls) b.className = cls;
    b.disabled = !!disabled; b.onclick = fn; return b;
  }

  function renderMarket() {
    updateWallet();
    document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === marketTab));
    const body = $('#market-body');
    body.innerHTML = '';
    if (marketTab === 'harvest') {
      body.appendChild(row(`<p class="hint">Was im Garten wächst, kannst du hier oder direkt im Garten antippen und ernten. Mit deinen Level-Punkten ✨ (${save.points}) kannst du es mit ⚡ sofort reif machen: 100 ✨ pro restlicher Minute.</p>`));
      for (const p of PRODUCERS) {
        if (!unlockedP(p)) {
          const how = p.task ? `Aufgabe „${TASK_BY_ID[p.task].name}“` : 'im Laden kaufen';
          body.appendChild(row(`<span class="me">${p.item}</span><span class="mt"><b>${p.name}</b><small>🔒 ${how}</small></span>`)).classList.add('locked');
          continue;
        }
        const left = timeLeft(p);
        const r = row(`<span class="me">${p.item}</span><span class="mt"><b>${p.name}</b><small>${p.yield + (has('u_basket') ? 1 : 0)} Stück alle ${Math.round(growMs(p) / 6000) / 10} Min.</small>
          <span class="bar"><i data-bar="${p.id}" style="width:${Math.min(100, 100 - (left / growMs(p)) * 100)}%"></i></span></span>`);
        if (left <= 0) r.appendChild(btn('Ernten', () => harvest(p), 'gold'));
        else {
          const col = document.createElement('div'); col.className = 'bcol';
          const s = document.createElement('span'); s.className = 'left'; s.dataset.left = p.id; s.textContent = fmtTime(left);
          const b = btn(`⚡ ${speedCost(p)} ✨`, () => speedUp(p), 'small', save.points < speedCost(p));
          b.dataset.speed = p.id;
          col.append(s, b); r.appendChild(col);
        }
        body.appendChild(r);
      }
    } else if (marketTab === 'orders') {
      fillOrders(); fillQuests();
      body.appendChild(row('<h3>📜 Bestellungen</h3>'));
      if (!save.orders.length) body.appendChild(row('<p class="hint">Noch wächst nichts. Leg im Hauptgarten das <b>Blumenbeet</b> an, dann kommen die ersten Bestellungen.</p>'));
      save.orders.forEach((o, i) => {
        const items = Object.entries(o.items).map(([it, q]) => `<span class="${(save.inv[it] || 0) >= q ? 'ok' : 'miss'}">${it} ${Math.min(save.inv[it] || 0, q)}/${q}</span>`).join(' ');
        const r = row(`<span class="mt"><b>${o.who}</b><small class="items">${items}</small><small>Lohn: ${o.coins} 🪙${o.star ? ' + 1 ⭐' : ''}</small></span>`);
        const col = document.createElement('div'); col.className = 'bcol';
        col.appendChild(btn('Liefern', () => deliver(i), 'gold', !canDeliver(o)));
        col.appendChild(btn('Andere', () => { save.orders.splice(i, 1); fillOrders(); persist(); renderMarket(); }, 'small'));
        r.appendChild(col);
        body.appendChild(r);
      });
      body.appendChild(row('<h3>🎯 Quests für zwischendurch</h3><p class="hint">Werden beim Spielen der Level erfüllt.</p>'));
      save.quests.forEach((q, i) => {
        const r = row(`<span class="mt"><b>${questText(q)}</b><small>${q.have}/${q.need} · Lohn: ${q.coins} 🪙</small>
          <span class="bar"><i style="width:${(q.have / q.need) * 100}%"></i></span></span>`);
        if (q.have >= q.need) r.appendChild(btn('Abholen', () => claimQuest(i), 'gold'));
        body.appendChild(r);
      });
    } else if (marketTab === 'shop') {
      body.appendChild(row('<p class="hint">Mit deinen Münzen kannst du den Garten erweitern. Tiere, Bäume und Deko erscheinen im Garten.</p>'));
      for (const s of SHOP) {
        const r = row(`<span class="me">${s.e}</span><span class="mt"><b>${s.name}</b><small>${s.desc}</small></span>`);
        if (has(s.id)) { const d = document.createElement('span'); d.className = 'left'; d.textContent = '✓ gekauft'; r.appendChild(d); }
        else r.appendChild(btn(`${s.cost} 🪙`, () => buy(s), 'gold', save.coins < s.cost));
        body.appendChild(r);
      }
    } else {
      const items = Object.entries(save.inv).filter(([, n]) => n > 0);
      body.appendChild(row('<p class="hint">Was du nicht für Bestellungen brauchst, kannst du auf dem Markt verkaufen. Bestellungen bringen aber mehr!</p>'));
      if (!items.length) body.appendChild(row('<p class="hint">Dein Lager ist noch leer – ernte zuerst etwas.</p>'));
      for (const [it, n] of items) {
        const r = row(`<span class="me">${it}</span><span class="mt"><b>${n} ${ITEMS[it].n}</b><small>${ITEMS[it].p} 🪙 pro Stück</small></span>`);
        const col = document.createElement('div'); col.className = 'bcol';
        col.appendChild(btn(`1 verkaufen`, () => sell(it, false), 'small'));
        col.appendChild(btn(`Alle (+${n * ITEMS[it].p} 🪙)`, () => sell(it, true), 'gold'));
        r.appendChild(col);
        body.appendChild(r);
      }
    }
  }

  function tick() {
    if (activeScreen === 'market' && marketTab === 'harvest') {
      for (const p of PRODUCERS) {
        if (!unlockedP(p)) continue;
        const el = document.querySelector(`[data-left="${p.id}"]`);
        const left = timeLeft(p);
        if (el && left <= 0) { renderMarket(); return; }
        if (el) el.textContent = fmtTime(left);
        const sb = document.querySelector(`[data-speed="${p.id}"]`);
        if (sb) { sb.textContent = `⚡ ${speedCost(p)} ✨`; sb.disabled = save.points < speedCost(p); }
        const bar = document.querySelector(`[data-bar="${p.id}"]`);
        if (bar) bar.style.width = Math.min(100, 100 - (left / growMs(p)) * 100) + '%';
      }
    }
    if (activeScreen === 'garden') { markRipe(); updateWallet(); }
  }
  setInterval(tick, 1000);

  document.querySelectorAll('.tabs button').forEach((b) => { b.onclick = () => { marketTab = b.dataset.tab; renderMarket(); }; });
  $('#market-btn').onclick = () => { showScreen('market'); renderMarket(); };
  $('#market-back').onclick = () => goGarden();

  /* ================= Knöpfe ================= */
  $('#play-btn').onclick = () => startLevel(save.level);
  $('#back-btn').onclick = () => {
    if (over || movesUsed === 0) return goGarden();
    showModal('<h2>Level verlassen?</h2><p>Dein Fortschritt in diesem Level geht verloren.</p>',
      [{ label: 'Weiterspielen', cls: 'primary' }, { label: 'Zum Garten', fn: goGarden }]);
  };
  $('#reset-btn').onclick = () => {
    showModal('<h2>Alles zurücksetzen?</h2><p>Level, Sterne, Garten, Erntelauf und das Fotoalbum werden gelöscht. Musik- und Ton-Einstellungen bleiben.</p>',
      [{ label: 'Abbrechen', cls: 'primary' },
       { label: 'Ja, zurücksetzen', fn: () => { save = loadSave(); Object.assign(save, { level: 1, stars: 0, done: [], coins: 0, points: 0, inv: {}, prod: {}, owned: [], orders: [], quests: [], mini: {}, album: {} }); leo.on = false; persist(); viewArea = 0; buildGarden(); renderGardenUI(); updateAlbumBtn(); } }]);
  };

  // Musik & Töne
  function applySound() {
    const st = save.settings || (save.settings = { music: true, sfx: true });
    if (window.Sound) { Sound.setMusic(st.music); Sound.setSfx(st.sfx); }
    $('#music-btn').textContent = st.music ? '🎵 Musik an' : '🎵 Musik aus';
    $('#sfx-btn').textContent = st.sfx ? '🔊 Töne an' : '🔇 Töne aus';
    $('#music-btn').classList.toggle('off', !st.music);
    $('#sfx-btn').classList.toggle('off', !st.sfx);
  }
  $('#music-btn').onclick = () => { applySound(); save.settings.music = !save.settings.music; persist(); applySound(); };
  $('#sfx-btn').onclick = () => { applySound(); save.settings.sfx = !save.settings.sfx; persist(); applySound(); };
  applySound();
  $('#album-btn').onclick = showAlbum;


  // Für Tests
  /* ================= Fotoalbum ================= */
  const PHOTOS = [
    { id: 'main', cap: 'Der Hauptgarten ist fertig', pic: '⛲🌳', bg: '#bfe3a8', hint: 'Erledige alle Aufgaben im Hauptgarten' },
    { id: 'leo_nap', cap: 'Leo „ruht nur die Augen aus“', pic: '👴💤', bg: '#cfe3ff', hint: 'Erwische Leo beim Nickerchen auf der Gartenbank oder dem Sofa' },
    { id: 'pumpkin', cap: 'Thomas mit Riesenkürbis', pic: '🧔🎃', bg: '#f7c77d', hint: 'Ernte im Erntelauf einen Kürbis' },
    { id: 'berry', cap: 'Mira nascht Erdbeeren', pic: '👧🍓', bg: '#ffc2c9', hint: 'Ernte im Erntelauf eine Erdbeere' },
    { id: 'carlo_hunt', cap: 'Carlo, der Held des Gartens', pic: '🐈💢', bg: '#ffe0a8', hint: 'Streichle Carlo, damit er auf die Jagd geht' },
    { id: 'carlo_mouse', cap: 'Carlo bringt ein Geschenk', pic: '🐈🐭', bg: '#e8d8c8', hint: 'Warte, bis Carlo etwas zum Marktstand bringt' },
    { id: 'stung', cap: 'Autsch! Team Sum-Sum war schneller', pic: '🐝😵', bg: '#fff1a8', hint: 'Komm dem Bienenschwarm zu nah' },
    { id: 'rain', cap: 'Spaziergang im Regen', pic: '☂️🌧️', bg: '#b9cde0', hint: 'Erlebe Regen im Erntelauf' },
    { id: 'hail', cap: 'Gerettet vor dem Hagel', pic: '⛺🌨️', bg: '#dfe8ee', hint: 'Deck bei Hagel ein Beet ab' },
    { id: 'helpers', cap: 'Die ganze Familie hilft mit', pic: '👦👧👨👩', bg: '#d3f3c6', hint: 'Hol alle Helfer in den Erntelauf' },
    { id: 'level20', cap: 'Level 20 geschafft!', pic: '🏆🌸', bg: '#ffe7a3', hint: 'Schaffe Level 20' },
    { id: 'season', cap: 'Eine neue Saison beginnt', pic: '🍂🌷', bg: '#f5d0a9', hint: 'Starte im Erntelauf eine neue Saison' },
    { id: 'all', cap: 'Der schönste Garten weit und breit', pic: '🏡💐', bg: '#ffd6e8', hint: 'Mach alle vier Gartenbereiche fertig' },
  ];
  function photo(id) {
    if (!save.album) save.album = {};
    if (save.album[id] || !PHOTOS.some((p) => p.id === id)) return;
    const d = new Date();
    save.album[id] = `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
    persist();
    window.Sound && Sound.play('camera');
    toast(`📸 Neues Foto im Album: ${PHOTOS.find((p) => p.id === id).cap}`);
    updateAlbumBtn();
  }
  function updateAlbumBtn() {
    const n = Object.keys(save.album || {}).length;
    $('#album-btn').textContent = `📸 Fotoalbum ${n}/${PHOTOS.length}`;
  }
  function showAlbum() {
    const al = save.album || {};
    const cards = PHOTOS.map((p, i) => {
      const r = ((i * 37) % 7) - 3;
      if (!al[p.id]) return `<div class="pol locked" style="--r:${r}deg"><div class="pic">❓</div><p>${p.hint}</p></div>`;
      return `<div class="pol" style="--r:${r}deg"><div class="pic" style="background:${p.bg}">${p.pic}</div><p>${p.cap}</p><small>${al[p.id]}</small></div>`;
    }).join('');
    showModal(`<h2>📸 Familien-Fotoalbum</h2><p class="album-sub">${Object.keys(al).length} von ${PHOTOS.length} Fotos</p><div class="album">${cards}</div>`,
      [{ label: 'Schließen', cls: 'primary' }]);
  }
  function checkAlbum() {
    if (areaDone(AREAS[0])) photo('main');
    if (AREAS.every(areaDone)) photo('all');
    if (save.level > 20) photo('level20');
    if (save.mini && save.mini.season > 0) photo('season');
    if (save.mini && save.mini.helpers >= 4) photo('helpers');
  }

  /* ================= Leos Mittagsschläfchen ================= */
  let leo = { on: false, left: 0, cd: 25, el: null };
  // Wo Leo einnicken kann: auf der Gartenbank oder auf dem Sofa im Wintergarten
  const NAP_SPOTS = { main: { task: 'bench', x: 74, y: 29 }, winter: { task: 'w_sofa', x: 30, y: 68 } };
  const napSpot = () => { const s = NAP_SPOTS[AREAS[viewArea].id]; return s && save.done.includes(s.task) ? s : null; };
  function renderLeo() {
    if (leo.el) { leo.el.remove(); leo.el = null; }
    const spot = napSpot();
    if (!leo.on || !spot) return;
    const el = document.createElement('div');
    el.className = 'item leo';
    el.style.left = spot.x + '%'; el.style.top = spot.y + '%';
    el.innerHTML = '<span class="leo-face">👴</span><span class="zzz">💤</span>';
    el.onclick = wakeLeo;
    gardenEl.appendChild(el);
    leo.el = el;
  }
  function wakeLeo() {
    if (!leo.on) return;
    leo.on = false; leo.cd = 60 + Math.random() * 60;
    save.coins += 10; persist(); updateWallet();
    window.Sound && Sound.play('click');
    toast('Leo schreckt hoch: „Ich hab nur die Augen ausgeruht!“ – Psst, nicht weitersagen: +10 🪙');
    photo('leo_nap');
    renderLeo();
  }
  setInterval(() => {
    const here = activeScreen === 'garden' && !!napSpot();
    if (leo.on) {
      leo.left -= 1;
      if (here && leo.left % 4 === 0) window.Sound && Sound.play('snore');
      if (leo.left <= 0) { leo.on = false; leo.cd = 40; renderLeo(); }
      return;
    }
    if (!here) return;
    if ((leo.cd -= 1) <= 0 && Math.random() < 0.15) { leo.on = true; leo.left = 40; renderLeo(); window.Sound && Sound.play('snore'); }
  }, 1000);

  // Schnittstelle für das Minispiel (minigame.js)
  window.KG = {
    save: () => save, persist, toast, showScreen, goGarden, showModal, photo,
    activeScreen: () => activeScreen,
  };

  /* ================= Hilfe ================= */
  let helpFrom = 'garden';
  function openHelp(topic) {
    helpFrom = activeScreen === 'help' ? helpFrom : activeScreen;
    document.querySelectorAll('#help-screen details').forEach((d) => { d.open = d.id === 'help-' + topic; });
    showScreen('help');
    const d = $('#help-' + topic);
    if (d) setTimeout(() => d.scrollIntoView({ block: 'start', behavior: 'smooth' }), 50);
  }
  document.querySelectorAll('[data-help]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); openHelp(b.dataset.help); }; });
  $('#help-back').onclick = () => {
    if (helpFrom === 'run') $('#run-btn').click();
    else if (helpFrom === 'market') { showScreen('market'); renderMarket(); }
    else if (helpFrom === 'game') showScreen('game');
    else goGarden();
  };

  // Spielstart (erst wenn alles oben definiert ist)
  buildGarden();
  renderGardenUI();
  updateAlbumBtn();
  checkAlbum();

  window.__kg = { leo: () => leo, renderLeo, showAlbum, get grid() { return grid; }, get goals() { return goals; }, get moves() { return moves; }, findMove, trySwap, get busy() { return busy; } };
})();
