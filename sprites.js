'use strict';
// Todos os desenhos do jogo são feitos por código e guardados em canvas prontos.
const INK = '#1b1524';

function makeSprite(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size * 2;
  const g = c.getContext('2d');
  g.scale(2, 2); g.translate(size / 2, size / 2);
  g.lineWidth = 2.5; g.strokeStyle = INK; g.lineJoin = g.lineCap = 'round';
  draw(g);
  pixelate(c, Math.round(size / 2.5));
  const w = document.createElement('canvas');
  w.width = w.height = c.width;
  const h = w.getContext('2d');
  h.drawImage(c, 0, 0);
  h.globalCompositeOperation = 'source-atop';
  h.fillStyle = '#fff'; h.fillRect(0, 0, w.width, w.height);
  return { img: c, hit: w, size };
}
/** Reduz o desenho para pixel art com bordas nítidas, no mesmo tamanho de pixel dos personagens. */
function pixelate(c, n) {
  const t = document.createElement('canvas'); t.width = t.height = n;
  const q = t.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, n, n);
  const d = q.getImageData(0, 0, n, n); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 105 ? 255 : 0;
  c.width = c.height = n; c.getContext('2d').putImageData(d, 0, 0);
}
function oval(g, x, y, rx, ry, fill, line = true) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = fill; g.fill(); if (line) g.stroke();
}
function poly(g, pts, fill, line = true) {
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
  g.closePath(); g.fillStyle = fill; g.fill(); if (line) g.stroke();
}
function eyes(g, x, y, gap, r, color = '#fff') {
  for (const s of [-1, 1]) { oval(g, x + s * gap, y, r, r, color, false); oval(g, x + s * gap + r * .3, y, r * .5, r * .6, INK, false); }
}
function limb(g, x1, y1, x2, y2, w, color) {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
  g.lineWidth = w + 4; g.strokeStyle = INK; g.stroke();
  g.lineWidth = w; g.strokeStyle = color; g.stroke();
  g.lineWidth = 2.5; g.strokeStyle = INK;
}

function brute(skin, dark, cloth, tusk) {
  return makeSprite(64, g => {
    limb(g, -7, 14, -8, 25, 7, dark); limb(g, 7, 14, 8, 25, 7, dark);
    limb(g, -14, 0, -20, 13, 7, skin); limb(g, 14, 0, 21, 12, 7, skin);
    oval(g, 0, 6, 15, 14, cloth);
    poly(g, [[-10, -14], [-23, -20], [-12, -6]], skin); poly(g, [[10, -14], [23, -20], [12, -6]], skin);
    oval(g, 0, -11, 13, 12, skin);
    eyes(g, 1, -13, 5, 3.4, '#ffe95c');
    g.beginPath(); g.moveTo(-5, -4); g.lineTo(7, -4); g.stroke();
    if (tusk) { poly(g, [[-5, -4], [-3, -10], [-1, -4]], '#fff'); poly(g, [[4, -4], [6, -10], [8, -4]], '#fff'); }
  });
}
function spider(body, leg) {
  return makeSprite(64, g => {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const y = -8 + i * 6;
      g.beginPath(); g.moveTo(s * 6, y * .5); g.lineTo(s * 17, y - 7); g.lineTo(s * 26, y + 5);
      g.lineWidth = 5; g.stroke(); g.lineWidth = 2.4; g.strokeStyle = leg; g.stroke(); g.strokeStyle = INK;
    }
    g.lineWidth = 2.5;
    oval(g, 0, -5, 12, 12, body); oval(g, 0, 10, 8, 7, leg);
    eyes(g, 0, 10, 3.4, 2.4, '#ff5151'); oval(g, 0, -6, 4, 5, leg, false);
  });
}
const SPR = {
  goblin: brute('#7fc142', '#4d7d26', '#8a5a35', false),
  orc: brute('#5b8f58', '#38603a', '#5a4b57', true),
  demon: brute('#d8432f', '#8c2320', '#43283a', true),
  spider: spider('#e0b72b', '#8a6713'),
  frostSpider: spider('#79cdef', '#2f749c'),
  skeleton: makeSprite(64, g => {
    limb(g, -5, 12, -7, 25, 4, '#e6e0cd'); limb(g, 5, 12, 7, 25, 4, '#e6e0cd');
    limb(g, -9, 0, -17, 10, 4, '#e6e0cd'); limb(g, 9, 0, 18, 7, 4, '#e6e0cd');
    limb(g, 18, 9, 24, -13, 3, '#a9b6c4');
    oval(g, 0, 5, 9, 11, '#cfc6ad');
    g.beginPath(); for (const y of [0, 5, 10]) { g.moveTo(-6, y); g.lineTo(6, y); } g.stroke();
    oval(g, 0, -13, 12, 11, '#f4efdf'); oval(g, -4, -13, 3.4, 4, INK, false); oval(g, 5, -13, 3.4, 4, INK, false);
    g.beginPath(); g.moveTo(-4, -5); g.lineTo(5, -5); g.stroke();
  }),
  bat: makeSprite(64, g => {
    for (const s of [-1, 1]) poly(g, [[s * 6, -2], [s * 17, -15], [s * 29, -8], [s * 24, 0], [s * 20, 8], [s * 14, 3], [s * 8, 9]], '#6d3e8f');
    poly(g, [[-8, -8], [-7, -18], [-1, -10]], '#8b53b2'); poly(g, [[8, -8], [7, -18], [1, -10]], '#8b53b2');
    oval(g, 0, 0, 10, 11, '#8b53b2'); eyes(g, 0, -2, 4, 3.2, '#ff6767');
    poly(g, [[-4, 5], [-2, 10], [0, 5]], '#fff', false); poly(g, [[4, 5], [2, 10], [0, 5]], '#fff', false);
  }),
  mage: makeSprite(64, g => {
    limb(g, 17, 24, 19, -17, 3, '#7d5530'); oval(g, 19, -20, 5, 5, '#ff62d6');
    poly(g, [[-15, 25], [-9, -5], [9, -5], [15, 25]], '#4a3188'); limb(g, 8, 4, 17, 6, 5, '#5e40a8');
    oval(g, 0, -9, 9, 9, '#241a3a'); eyes(g, 0, -9, 3.6, 2.8, '#ff62d6');
    poly(g, [[-15, -12], [15, -12], [4, -20], [-3, -31], [-7, -19]], '#5e40a8');
  }),
  golem: makeSprite(80, g => {
    limb(g, -10, 18, -11, 29, 12, '#5d5a66'); limb(g, 10, 18, 11, 29, 12, '#5d5a66');
    limb(g, -22, -4, -27, 17, 13, '#7b7785'); limb(g, 22, -4, 27, 17, 13, '#7b7785');
    poly(g, [[-22, -12], [-8, -20], [14, -19], [24, -8], [18, 20], [-16, 21]], '#8f8b99');
    poly(g, [[-10, -17], [-7, -31], [8, -32], [12, -17]], '#a5a1af');
    oval(g, -2, -24, 2.6, 2.6, '#ff9d2e', false); oval(g, 6, -24, 2.6, 2.6, '#ff9d2e', false);
    g.strokeStyle = '#ff9d2e'; g.beginPath(); g.moveTo(-9, -8); g.lineTo(-1, 2); g.lineTo(-5, 12); g.moveTo(-1, 2); g.lineTo(10, 6); g.stroke();
  }),
  dragon: makeSprite(150, g => {
    for (const s of [-1, 1]) poly(g, [[s * 14, -6], [s * 36, -48], [s * 70, -34], [s * 62, -10], [s * 52, -8], [s * 44, 12], [s * 34, 6], [s * 22, 22]], '#a02424');
    poly(g, [[-10, 38], [0, 70], [12, 38]], '#c9352c');
    oval(g, 0, 16, 24, 31, '#d8432f'); oval(g, 0, 20, 14, 23, '#f5b45e', false);
    poly(g, [[-14, -30], [-28, -56], [-6, -40]], '#f3e4c2'); poly(g, [[14, -30], [28, -56], [6, -40]], '#f3e4c2');
    oval(g, 0, -22, 21, 19, '#d8432f'); oval(g, 0, -11, 13, 9, '#e9604a');
    eyes(g, 0, -26, 9, 5, '#ffe95c'); oval(g, -5, -13, 2, 2, INK, false); oval(g, 5, -13, 2, 2, INK, false);
    poly(g, [[-9, -5], [-6, 3], [-3, -4]], '#fff'); poly(g, [[9, -5], [6, 3], [3, -4]], '#fff');
  }),
  lich: makeSprite(150, g => {
    limb(g, 42, 60, 46, -42, 6, '#53407a'); oval(g, 46, -50, 12, 12, '#54f0a5');
    poly(g, [[-38, 64], [-28, 45], [-22, -10], [22, -10], [28, 45], [38, 64], [14, 56], [0, 68], [-14, 56]], '#33264f');
    limb(g, 18, 4, 43, 10, 9, '#4a3772'); limb(g, -18, 4, -38, 22, 9, '#4a3772');
    oval(g, 0, -24, 21, 22, '#e9e5d2'); oval(g, -8, -25, 6, 7, INK, false); oval(g, 9, -25, 6, 7, INK, false);
    oval(g, -7, -25, 2.6, 2.6, '#54f0a5', false); oval(g, 10, -25, 2.6, 2.6, '#54f0a5', false);
    g.beginPath(); g.moveTo(-8, -9); g.lineTo(9, -9); g.stroke();
    poly(g, [[-22, -36], [-26, -62], [-12, -48], [0, -68], [12, -48], [26, -62], [22, -36]], '#e2b13c');
  }),
  spiderQueen: makeSprite(150, g => {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const y = -18 + i * 15;
      g.beginPath(); g.moveTo(s * 14, y * .5); g.lineTo(s * 44, y - 20); g.lineTo(s * 66, y + 16);
      g.lineWidth = 11; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#54266e'; g.stroke(); g.strokeStyle = INK;
    }
    g.lineWidth = 3;
    oval(g, 0, -16, 34, 34, '#8437a8'); poly(g, [[-10, -34], [10, -34], [-10, 0], [10, 0]], '#ff5fae');
    oval(g, 0, 26, 21, 18, '#54266e'); eyes(g, 0, 28, 8, 5, '#ff5151'); eyes(g, 0, 18, 4, 3, '#ff5151');
    poly(g, [[-10, 40], [-6, 54], [-2, 42]], '#fff'); poly(g, [[10, 40], [6, 54], [2, 42]], '#fff');
  }),
};
function hero(cape, armor, hair, extra) {
  return makeSprite(64, g => {
    poly(g, [[-9, -4], [-20, 21], [-3, 24], [8, -2]], cape);
    limb(g, -5, 13, -6, 25, 6, '#4b3527'); limb(g, 5, 13, 6, 25, 6, '#4b3527');
    oval(g, 0, 6, 10, 12, armor); limb(g, 7, 2, 16, 7, 5, armor);
    oval(g, 0, -11, 12, 12, '#f3c79b'); eyes(g, 3, -10, 4.5, 2.8);
    extra(g, hair);
  });
}
const HERO_SPR = {
  arqueira: hero('#2d7fc0', '#d67a2c', '#f0c84b', (g, h) => {
    poly(g, [[-13, -8], [-14, -20], [0, -26], [13, -19], [12, -14], [-4, -16]], h);
    g.lineWidth = 6; g.beginPath(); g.arc(12, 6, 15, -1.2, 1.2); g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#58e08e'; g.stroke();
    g.lineWidth = 1.2; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(17, -8); g.lineTo(17, 20); g.stroke();
  }),
  cavaleiro: hero('#c0392b', '#aab7c6', '#8794a5', (g, h) => {
    poly(g, [[-13, -5], [-14, -18], [0, -26], [14, -18], [14, -13], [-3, -13], [-4, -3]], h);
    poly(g, [[-2, -25], [-14, -32], [-10, -18]], '#e54b3c');
    poly(g, [[15, 8], [18, -20], [22, -25], [25, -20], [21, 9]], '#e8f2ff'); limb(g, 13, 8, 24, 9, 2, '#e2b13c');
  }),
  maga: hero('#6a3bb0', '#8d56d8', '#e85fb4', (g, h) => {
    poly(g, [[-13, 2], [-15, -14], [-4, -15], [-9, 4]], h);
    poly(g, [[-18, -14], [18, -14], [6, -20], [-2, -31], [-9, -20]], '#5a2f9b');
    limb(g, 18, 23, 20, -13, 3, '#7d5530'); oval(g, 20, -16, 5, 5, '#6fe6ff');
  }),
};

function glowSprite(color) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(.12, color); r.addColorStop(1, 'transparent');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c;
}
const glowCache = {};
const glow = color => glowCache[color] || (glowCache[color] = glowSprite(color));

const THEMES = [
  { name: 'Campina Verde', sky: { k: 'chuva', a: .55, from: 2 }, a: '#4f9a35', b: '#46892f', c: '#5fae42', deco: '#36702a', rock: '#8b9489' },
  { name: 'Cidade Perdida', sky: { k: 'chuva', a: .85, from: 0 }, city: true, a: '#7b8296', b: '#747b8f', c: '#868da1', deco: '#5f6679', rock: '#6b7183' },
  { name: 'Deserto Rubro', a: '#c08146', b: '#b27439', c: '#cd9155', deco: '#8f5b2c', rock: '#8d6a52' },
  { name: 'Pântano Sombrio', sky: { k: 'chuva', a: 1, from: 0 }, a: '#5b6432', b: '#50582b', c: '#6a743b', deco: '#39401f', rock: '#626459' },
  { name: 'Geleira Eterna', sky: { k: 'neve', a: 1, from: 0 }, fly: '#e4f6ff', a: '#7fb2d0', b: '#73a6c5', c: '#93c3dd', deco: '#5b8fb0', rock: '#d8eef8' },
  { name: 'Fortaleza de Lava', sky: { k: 'cinzas', a: 1, from: 0 }, fly: '#ff7a2e', a: '#573536', b: '#4b2c2f', c: '#64403f', deco: '#e0672c', rock: '#38262b' },
  { name: 'Abismo Arcano', fly: '#b98cff', a: '#453a86', b: '#3b3177', c: '#5247a0', deco: '#8f6ae0', rock: '#2b245c' },
];
for (const t of THEMES) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.scale(.4, .4);
  g.fillStyle = t.a; g.fillRect(0, 0, 320, 320);
  g.fillStyle = t.b; g.fillRect(0, 0, 160, 160); g.fillRect(160, 160, 160, 160);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) {
    g.fillStyle = i % 3 ? t.c : t.deco; g.globalAlpha = i % 3 ? .4 : .5;
    g.beginPath(); g.ellipse(12 + rnd() * 296, 12 + rnd() * 296, 2 + rnd() * 7, 1 + rnd() * 3, 0, 0, 7); g.fill();
  }
  t.tile = c;
  t.rockSpr = makeSprite(60, q => { poly(q, [[-20, 12], [-14, -10], [4, -20], [20, -2], [18, 12]], t.rock); poly(q, [[-9, -7], [4, -15], [9, -4], [-3, 0]], '#ffffff30', false); });
  t.tuftSpr = makeSprite(40, q => { q.strokeStyle = t.deco; q.lineWidth = 3; q.beginPath(); for (let i = -2; i < 3; i++) { q.moveTo(i * 3, 8); q.lineTo(i * 6, -3 - (i ? 0 : 5)); } q.stroke(); });
}
