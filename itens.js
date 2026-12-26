'use strict';
/* Itens do chão: orbes de XP, moedas, corações e ímã. Cada um é uma folha de 16 quadros já com o brilho pintado,
   então desenhar centenas custa uma cópia de imagem por item. */
const IT = {}, IT_N = 16, IT_S = 88; // o desenho tem o dobro do tamanho final, para ficar liso
const XP_TIER = [['#5ce1ff', '#0a6fc4', 13], ['#7dff7a', '#128a3c', 15], ['#ffd84a', '#d07a08', 18], ['#ff7ac0', '#b0177a', 22]];
const xpTier = v => v >= 40 ? 3 : v >= 8 ? 2 : v >= 3 ? 1 : 0;
function itemSheet(draw) {
  const c = document.createElement('canvas'); c.width = IT_S * IT_N; c.height = IT_S; const q = c.getContext('2d');
  for (let i = 0; i < IT_N; i++) { q.save(); q.beginPath(); q.rect(i * IT_S, 0, IT_S, IT_S); q.clip(); q.translate((i + .5) * IT_S, IT_S / 2); draw(q, i / IT_N); q.restore(); } return c;
}
function halo(q, c, r, a) { const l = q.createRadialGradient(0, 0, 0, 0, 0, r); l.addColorStop(0, c); l.addColorStop(1, c + '00'); q.globalAlpha = a; q.fillStyle = l; q.fillRect(-r, -r, r * 2, r * 2); q.globalAlpha = 1; }
function setupItens() {
  XP_TIER.forEach(([c, d, r], n) => IT['xp' + n] = itemSheet((q, u) => {
    const w = u * TAU; halo(q, c, r * 2 + Math.sin(w) * 2, .55);
    const l = q.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r); l.addColorStop(0, '#ffffff'); l.addColorStop(.35, c); l.addColorStop(1, d); q.fillStyle = l; q.beginPath(); q.arc(0, 0, r, 0, TAU); q.fill(); q.strokeStyle = '#0b1430'; q.lineWidth = 3; q.stroke();
    q.save(); q.beginPath(); q.arc(0, 0, r - 1.5, 0, TAU); q.clip(); q.strokeStyle = '#ffffff'; q.lineCap = 'round'; // energia girando por dentro
    for (let k = 0; k < 2; k++) { q.globalAlpha = .55; q.lineWidth = r * .16; q.beginPath(); q.arc(0, 0, r * .62, w + k * Math.PI, w + k * Math.PI + 1.1); q.stroke(); }
    q.globalAlpha = .9; q.fillStyle = '#fff'; const s = r * (.42 + .06 * Math.sin(w * 2)); q.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, z = k % 2 ? s * .32 : s; q.lineTo(Math.cos(a) * z, Math.sin(a) * z); } q.fill(); q.restore();
    q.globalAlpha = .85; q.fillStyle = '#fff'; q.beginPath(); q.ellipse(-r * .36, -r * .5, r * .28, r * .15, -.6, 0, TAU); q.fill(); q.globalAlpha = 1;
  }));
  IT.coin = itemSheet((q, u) => {
    const r = 17, k = Math.cos(u * TAU), w = Math.max(.12, Math.abs(k)), side = Math.sin(u * TAU) > 0 ? 1 : -1; halo(q, '#ffc83a', 32, .4);
    q.fillStyle = '#0b1430'; q.beginPath(); q.ellipse(side * 2, 0, r * w + 5, r + 2.5, 0, 0, TAU); q.fill(); q.fillStyle = '#a85f08'; q.beginPath(); q.ellipse(side * 3.4 * (1 - w * .6), 0, r * w + 1.8, r, 0, 0, TAU); q.fill(); // espessura
    const l = q.createLinearGradient(-r * w, -r, r * w, r); l.addColorStop(0, '#fff3b0'); l.addColorStop(.45, '#ffc92e'); l.addColorStop(1, '#ef9410'); q.fillStyle = l; q.beginPath(); q.ellipse(0, 0, r * w, r, 0, 0, TAU); q.fill();
    if (w > .25) { q.save(); q.scale(w, 1); q.strokeStyle = '#c67a0a'; q.lineWidth = 2; q.beginPath(); q.arc(0, 0, r * .72, 0, TAU); q.stroke(); q.fillStyle = '#a85f08'; const crown = dy => { q.beginPath(); for (const [x, y] of [[-8, 6], [-9, -5], [-4, 0], [0, -8], [4, 0], [9, -5], [8, 6]]) q.lineTo(x, y + dy); q.fill(); }; crown(1.6); q.fillStyle = '#fff6c8'; crown(0);
      q.beginPath(); q.arc(0, 0, r, 0, TAU); q.clip(); q.globalAlpha = .55; q.fillStyle = '#fff'; const x = (u * 2 % 1) * 70 - 35; q.beginPath(); q.moveTo(x, -20); q.lineTo(x + 7, -20); q.lineTo(x - 7, 20); q.lineTo(x - 14, 20); q.fill(); q.restore(); }
  });
  IT.heart = itemSheet((q, u) => {
    const b = 1 + .1 * Math.max(0, Math.sin(u * TAU)) + .06 * Math.max(0, Math.sin(u * TAU + 2.4)); halo(q, '#ff4a6e', 42, .55); q.scale(b, b);
    const p = () => { q.beginPath(); q.moveTo(0, 19); q.bezierCurveTo(-31, -2, -21, -23, -9, -20); q.bezierCurveTo(-3, -19, 0, -13, 0, -11); q.bezierCurveTo(0, -13, 3, -19, 9, -20); q.bezierCurveTo(21, -23, 31, -2, 0, 19); };
    p(); const l = q.createRadialGradient(-8, -10, 2, 0, 0, 28); l.addColorStop(0, '#ffc2cc'); l.addColorStop(.35, '#ff4a62'); l.addColorStop(1, '#b30f3a'); q.fillStyle = l; q.fill(); q.strokeStyle = '#0b1430'; q.lineWidth = 3; q.stroke();
    q.fillStyle = '#fff'; q.fillRect(-2.6, -8, 5.2, 16); q.fillRect(-8, -2.6, 16, 5.2); q.globalAlpha = .8; q.beginPath(); q.ellipse(-11, -11, 5, 3, -.7, 0, TAU); q.fill(); q.globalAlpha = 1;
  });
}
const IT_K = { xp: .5, coin: .5, heart: .62 };
function drawGem(o) {
  const y = o.y - o.z + Math.sin(G.t * 3.4 + o.x) * 2 - 2;
  if (o.k === 'chest') return drawChest(o, y);
  g.fillStyle = '#0003'; g.beginPath(); g.ellipse(o.x, o.y + 10, 7, 2.8, 0, 0, TAU); g.fill();
  if (o.k === 'mag') { g.globalAlpha = .45; lit('#7fd4ff', o.x, y, 26); g.globalAlpha = 1; for (let i = 0; i < 2; i++) { const u = (G.t * .8 + i * .5) % 1; g.globalAlpha = 1 - u; g.strokeStyle = '#7fd4ff'; g.lineWidth = 2; g.beginPath(); g.arc(o.x, y, 32 - u * 18, 0, TAU); g.stroke(); } g.globalAlpha = 1; return drawIcon('ima', '#c4ecff', o.x, y, 34); }
  const s = o.k === 'xp' ? IT['xp' + xpTier(o.v)] : IT[o.k], z = IT_S * IT_K[o.k], f = Math.floor(G.t * 14 + o.x * .13 + o.y * .07) & 15, put1 = (x, y, k) => g.drawImage(s, f * IT_S, 0, IT_S, IT_S, x - z * k / 2, y - z * k / 2, z * k, z * k);
  if (o.pull && o.sp > 160 && quality > .5) { const dx = o.x - P.x, dy = o.y - P.y, d = Math.hypot(dx, dy) || 1, l = Math.min(24, o.sp * .03); g.globalAlpha = .4; put1(o.x + dx / d * l * .55, y + dy / d * l * .55, .78); g.globalAlpha = .2; put1(o.x + dx / d * l, y + dy / d * l, .55); g.globalAlpha = 1; } // rastro ao ser puxado
  put1(o.x, y, 1);
}
