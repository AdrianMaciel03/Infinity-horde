'use strict';
// iPhones com iOS 15 ainda não têm roundRect
CanvasRenderingContext2D.prototype.roundRect ??= function (x, y, w, h, r = 0) { r = Math.min(+r || 0, Math.abs(w) / 2, Math.abs(h) / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
/* Imagens prontas (pasta assets), ícones e cenário da cidade.
   Heróis, inimigos e chefes têm folhas próprias, com oito direções. */
// inimigos comuns em 3D: ver inimigos.js. low = corpo baixo para os tiros; big = célula maior
const FOE_SHEET = (foot, big, more) => ({ px: 1.5, foot, foe: big ? [176, 152, 88, 112] : [128, 112, 64, 84], rows: {}, ...more });
const BOSS_SHEET = as => ({ px: 1.5, foot: 30, beast: as, as, rows: {} }); // chefes em 3D: ver chefes.js
const HERO_SHEET = id => ({ px: id === 'anao' ? 1.8 : 2, foot: 22, hero: 1, as: id }); // oito direções: ver hero.js
// px = tamanho de cada pixel no mundo; foot = distância do centro do personagem até o chão
const FACES = ['cavaleiro', 'arqueira', 'maga', 'barbaro', 'sombra', 'engenheiro', 'valquiria', 'necromante', 'druida', 'paladino', 'carrasco', 'samurai', 'piromante', 'gelida', 'anao']; // ordem dos retratos em assets/retratos.png
const SHEETS = {
  goblin: FOE_SHEET(20, 0, { low: 1 }), orc: FOE_SHEET(28, 1, { low: 1 }), demon: FOE_SHEET(27, 1, { low: 1 }), golem: FOE_SHEET(34, 1),
  mago: FOE_SHEET(21, 0, { as: 'mage' }), skeleton: FOE_SHEET(20), spider: FOE_SHEET(16), frostSpider: FOE_SHEET(17), bat: FOE_SHEET(34),
  zumbi: FOE_SHEET(20, 0, { gore: '#5f7d2c' }), zumbi2: FOE_SHEET(20, 0, { gore: '#5f7d2c' }),
  // chefes: só os dos próximos rounds ficam na memória, ver supremos.js
  dragao: BOSS_SHEET('dragon'), aranha: BOSS_SHEET('spiderQueen'), lich: BOSS_SHEET('lich'), azgaroth: BOSS_SHEET('azgaroth'), colosso: BOSS_SHEET('colosso'), hidra: BOSS_SHEET('hidra'),
  minotauro: BOSS_SHEET('minotauro'), escorpiao: BOSS_SHEET('escorpiao'), anciao: BOSS_SHEET('anciao'),
  olho: BOSS_SHEET('olho'), vazio: BOSS_SHEET('vazio'), serafim: BOSS_SHEET('serafim'),
  ...Object.fromEntries(FACES.map(k => [k + '8', HERO_SHEET(k)])),
};
/** Na cidade, goblins e esqueletos aparecem como zumbis. Os atributos são os mesmos. */
const CITY_SKIN = { goblin: 'zumbi', skeleton: 'zumbi2' };
const ART = {};
/** Já entrega a imagem aberta: sem isso, ela só seria aberta ao aparecer, e o jogo travava na chegada do chefe. */
const loadImage = src => new Promise(ok => { const i = new Image(); i.onload = () => window.createImageBitmap ? createImageBitmap(i).then(ok, () => ok(i)) : ok(i); i.onerror = () => ok(null); i.src = src; });
async function loadArt() {
  await Promise.all([
    ...Object.entries(SHEETS).map(async ([id, s]) => {
      if (s.beast || s.hero) return; // entram na memória só quando fazem falta
      const img = await loadImage(`assets/${s.foe ? 'f/' : ''}${id}.png`); if (!img) return; // sem a imagem, fica o desenho original
      if (s.foe) { SPR[s.as || id] = { ...s, sheet: img, cut: CELLS[id] }; return; } // clareiam com a própria folha, sem cópia branca
      const hit = document.createElement('canvas'); hit.width = img.width; hit.height = img.height;
      const q = hit.getContext('2d'); q.drawImage(img, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#fff'; q.fillRect(0, 0, hit.width, hit.height);
      SPR[s.as || id] = { ...s, sheet: img, hit };
    }),
    needHero(save.hero), loadImage('assets/retratos.png').then(i => ART.faces = i),
    loadImage('assets/arrow.png').then(i => ART.arrow = i),
    loadImage('assets/cenario.png').then(i => ART.props = i),
    loadImage('assets/predios.png').then(i => ART.city = i),
  ]);
}
/** anim = [nome, progresso de 0 a 1] */
function drawAnim(s, x, y, k, flip, white, anim, tilt = 0) {
  const [row, n] = s.rows[anim[0]], i = Math.min(n - 1, Math.max(0, Math.floor(anim[1] * n))), u = s.px * k;
  g.save(); g.imageSmoothingEnabled = false; g.translate(x, y + s.foot * k); if (tilt) g.rotate(tilt); g.scale(flip ? -u : u, u);
  g.drawImage(white ? s.hit : s.sheet, i * 64, row * 64, 64, 64, -32, -45, 64, 64); g.restore();
}
const foeAnim = e => e.atkT > 0 ? ['attack', 1 - e.atkT / .55] : ['walk', (G.t * e.spd * .02 + e.ph) % 1];

/* ===== Ícones ===== */
const ico = (k, c = 'currentColor') => `<svg class="ico" viewBox="0 0 512 512" style="fill:${c}" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const iconSpr = {};
function drawIcon(k, c, x, y, size) {
  const s = iconSpr[k] || (iconSpr[k] = makeSprite(30, q => { q.scale(24 / 512, 24 / 512); q.translate(-256, -256); const p = new Path2D(ICON[k]); q.lineWidth = 90; q.stroke(p); q.fillStyle = c; q.fill(p); }));
  g.save(); g.imageSmoothingEnabled = false; g.drawImage(s.img, x - size / 2, y - size / 2, size, size); g.restore();
}

/* ===== Cidade: quarteirões de 640 com até quatro prédios ===== */
const BUILDINGS = [[0,0,94,141,44,107],[94,0,90,136,39,105],[184,0,82,102,36,70],[266,0,97,125,48,93],[363,0,87,80,42,54],[450,0,90,129,43,98],[540,0,100,139,50,105],[640,0,89,97,44,71],[0,141,82,78,40,56],[82,141,91,103,42,77]];
const BLOCK = 640, SLOT = 130, B_PX = 1.5;
function buildingAt(ix, iy) { // ix, iy contam vagas: duas por quarteirão em cada eixo
  const h = cellHash(ix * 1.7 + 3, iy * 2.3 + 11); if (h > .5) return null;
  const pos = i => Math.floor(i / 2) * BLOCK + BLOCK / 2 + (i & 1 ? SLOT : -SLOT);
  return { bld: BUILDINGS[Math.floor(h * 2 * BUILDINGS.length)], x: pos(ix), y: pos(iy) };
}
const slotOf = v => { const c = Math.floor(v / BLOCK); return c * 2 + (v - c * BLOCK > BLOCK / 2 ? 1 : 0); };
let tallFoes = []; // chefe e elites deste quadro: o prédio também fica translúcido na frente deles
function cityList() {
  const out = []; if (G.final || !G.theme.city || !ART.city) return out; tallFoes = enemies.filter(e => e.hp > 0 && (e.boss || e.elite));
  for (let ix = slotOf(cam.x - VW / 2 - 90); ix <= slotOf(cam.x + VW / 2 + 90); ix++) for (let iy = slotOf(cam.y - VH / 2 - 60); iy <= slotOf(cam.y + VH / 2 + 230); iy++) { const b = buildingAt(ix, iy); if (b) out.push(b); }
  return out;
}
function drawBuilding(b) {
  const [sx, sy, w, h, ax, ay] = b.bld, x = b.x - ax * B_PX, y = b.y - ay * B_PX;
  g.save(); g.imageSmoothingEnabled = false; g.fillStyle = '#0003'; g.beginPath(); g.ellipse(b.x + 22, b.y + 8, 82, 48, 0, 0, TAU); g.fill();
  const hid = (q, m) => q.y < b.y - (q === P ? 0 : 20) && q.y > y - 10 - m && q.x > x - m && q.x < x + w * B_PX + m;
  if (hid(P, 15) || tallFoes.some(e => hid(e, e.boss ? 55 : 15))) g.globalAlpha = .45;
  g.drawImage(ART.city, sx, sy, w, h, x, y, w * B_PX, h * B_PX); g.restore();
}
function drawRoads(x0, y0, w, h) {
  const lane = (vert, p) => {
    const box = (o, s, a, l) => vert ? g.fillRect(p + o, a, s, l) : g.fillRect(a, p + o, l, s), a0 = vert ? y0 : x0, len = vert ? h : w;
    g.fillStyle = '#9aa0b2'; box(-62, 124, a0, len); g.fillStyle = '#434855'; box(-54, 108, a0, len);
  };
  const each = (from, size, f) => { for (let p = Math.floor((from - 70) / BLOCK) * BLOCK; p < from + size + 70; p += BLOCK) f(p); };
  each(x0, w, p => lane(true, p)); each(y0, h, p => lane(false, p));
  g.fillStyle = '#434855'; each(x0, w, p => g.fillRect(p - 54, y0, 108, h)); // cruzamentos sem calçada
  g.fillStyle = '#d9c46a';
  each(x0, w, p => { for (let y = Math.floor(y0 / 40) * 40; y < y0 + h; y += 40) if (Math.abs(y + 10 - Math.round(y / BLOCK) * BLOCK) > 70) g.fillRect(p - 2.5, y, 5, 20); });
  each(y0, h, p => { for (let x = Math.floor(x0 / 40) * 40; x < x0 + w; x += 40) if (Math.abs(x + 10 - Math.round(x / BLOCK) * BLOCK) > 70) g.fillRect(x, p - 2.5, 20, 5); });
}
