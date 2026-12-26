'use strict';
/* Tesouro nas ruínas: parte delas tem um baú, com um elite e guardas em volta, parados até o herói chegar perto.
   Do round 10 em diante, alguns são lendários: prêmio garantido, mas com guardião, reforços e tempo para vencer.
   O tesouro ao alcance fica em G.tes, um por vez. Os que já foram abertos ficam em G.abertos (texto), guardado com a partida. */
const TES_DE = 3, TES_VE = 850, TES_LARGA = 1350, TES_C = '#ffc24a', LEG_DE = 10, LEG_T = 75, LEG_C = '#ff8a3d';
const tesKey = (cx, cy) => THEMES.indexOf(G.theme) + ':' + cx + ',' + cy + ';';
/** Esta ruína tem baú? O sorteio é do mapa: a mesma partida dá sempre a mesma resposta. */
const temTesouro = (cx, cy) => cellHash(cx * 4.1 + mapaSeed % 71, cy * 2.9 + 13) < .35 && !!ruinaAt(G.theme, cx, cy, patchAt(G.theme, Math.floor(cx / 2), Math.floor(cy / 2))) && !(G.abertos || '').includes(';' + tesKey(cx, cy));
function achaTesouro() {
  let b = null, bd = TES_VE; const c0 = Math.floor(P.x / CHUNK), l0 = Math.floor(P.y / CHUNK), n = Math.ceil(TES_VE / CHUNK);
  for (let cx = c0 - n; cx <= c0 + n; cx++) for (let cy = l0 - n; cy <= l0 + n; cy++) { const d = Math.hypot(cx * CHUNK + 160 - P.x, cy * CHUNK + 160 - P.y); if (d < bd && temTesouro(cx, cy)) { bd = d; b = [cx, cy]; } }
  return b && [...b, bd];
}
function poeTesouro([cx, cy]) {
  const t = G.tes = { k: 'bau', ruina: true, evento: 1, x: cx * CHUNK + 160, y: cy * CHUNK + 168, t: 99, key: tesKey(cx, cy), leg: G.round >= LEG_DE && cellHash(cx * 7.7 + 3, cy * 6.1 + mapaSeed % 53) < .4 }, n = Math.min(8, 4 + Math.floor(G.round / 6)); solidKey = ''; ROTA.t = -1;
  let type = rollType(true); if (type === 'bat' || type === 'mage') type = 'goblin';
  for (let i = 0; i < n; i++) { const a = i / n * TAU + .4, e = addEnemy(type, t.x + Math.cos(a) * 62, t.y - 14 + Math.sin(a) * 40, t.leg ? i < 3 : !i); e.post = t; if (t.leg && !i) { e.hp = e.max *= 3; e.dmg *= 1.25; e.spd *= 1.15; t.guardiao = e; } }
  t.left = n; if (t.leg) { banner('Tesouro lendário!', `Vença o guardião e a guarda em ${LEG_T} segundos`); snd('bossin'); G.tesVisto = true; }
  if (!G.tesVisto) { G.tesVisto = true; banner('Tesouro nas ruínas!', 'Um elite guarda o baú. Siga a seta se quiser enfrentar'); snd('elite'); }
}
/** Some com o tesouro. Guardas que nem acordaram vão junto; os outros viram inimigos comuns. */
function largaTesouro() { const t = G.tes; if (!t) return; for (const e of enemies) if (e.post === t && !t.wake) e.hp = 0; G.tes = null; G.tesT = 1; solidKey = ''; }
/** Mapa novo ou luta final: as ruínas daqui deixam de existir. */
function roundTesouro(newMap) { if (newMap || G.final) largaTesouro(); }
function updateTesouro(dt) {
  const t = G.tes;
  if (!t) {
    if (G.round < TES_DE || G.isBoss || (G.tesT = (G.tesT || 0) - dt) > 0) return; G.tesT = .5;
    const a = achaTesouro(); if (a && a[2] > 330 && enemies.length < 280) poeTesouro(a); return; // nunca surge em cima do herói
  }
  const d = Math.hypot(P.x - t.x, P.y + 21 - t.y); if (!t.wake && d > TES_LARGA) return largaTesouro();
  t.left = enemies.reduce((n, e) => n + (e.post === t && e.hp > 0 ? 1 : 0), 0);
  if (t.leg && t.wake && !t.open && t.left) {
    t.falta = (t.falta ?? LEG_T) - dt; const b = t.guardiao;
    if (b.hp > 0 && b.hp < b.max * .5 && !t.reforco) { t.reforco = true; for (let i = 0; i < 6; i++) addEnemy(b.type, ...spawnPos(i / 6 * TAU)).post = t; banner('Reforços!', 'O guardião chamou ajuda'); snd('elite'); return; }
    if (t.falta <= 0) { G.abertos = (G.abertos || ';') + t.key; largaTesouro(); smoke(t.x, t.y - 14, { n: 8, r: 16, v: 60, t: .9 }); banner('O baú sumiu', 'O tempo do tesouro lendário acabou'); snd('close'); return; }
  }
  if (!t.left && !t.open) { t.open = true; snd('magnet'); } if (t.open && d < 52) abreTesouro(t);
}
function abreTesouro(t) {
  G.abertos = (G.abertos || ';') + t.key; G.tes = null; G.tesT = 2; solidKey = ''; ROTA.t = -1;
  for (let i = 0; i < 10; i++) drop('coin', t.x + rand(-40, 40), t.y + rand(-10, 34), 2 + Math.floor(G.round / 3));
  drop('xp', t.x, t.y + 20, Math.ceil(P.need * .3)); drop('heart', t.x + 14, t.y + 26, 1); openChest(t.leg ? 2 : 0); explosionVfx(t.x, t.y - 14, 26, 'luz', t.leg ? LEG_C : TES_C); banner(t.leg ? 'Lendário!' : 'Tesouro!', t.leg ? 'O guardião caiu e o prêmio é seu' : 'As ruínas guardam outros');
}
/** Coluna de luz do baú lendário e marca do guardião. */
function drawTesouro() {
  const t = G.tes; if (!t?.leg) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .3 + .1 * Math.sin(G.t * 4); lit(LEG_C, t.x, t.y - 16, 90); g.fillStyle = LEG_C; g.fillRect(t.x - 11, t.y - 190, 22, 180); g.restore();
  const b = t.guardiao; if (b.hp <= 0) return; g.save(); g.translate(b.x, b.y + b.r * 1.3); g.scale(1, .45); g.rotate(G.t); g.globalAlpha = .9; g.drawImage(runeTex(LEG_C), -b.r * 2, -b.r * 2, b.r * 4, b.r * 4); g.restore();
}
/** Aviso sobre o baú ou seta até ele; "off" é a posição da última seta desenhada. */
function setaTesouro(off) {
  const t = G.tes; if (!t || G.boss) return; const dx = t.x - cam.x, dy = t.y - 25 - cam.y;
  if (off && !t.wake) return; // já há uma seta na tela
  if (Math.abs(dx) > VW / 2 - 10 || Math.abs(dy) > VH / 2 - 30) return void edgeArrow(dx, dy, 'bau', t.leg ? LEG_C : TES_C, off);
  const s = t.open ? 'Abra o baú!' : `${t.leg ? 'Lendário · ' : ''}Guardas: ${t.left}${t.leg ? ` · ${Math.ceil(t.falta ?? LEG_T)} s` : ''}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 3.5; g.font = '900 14px "Trebuchet MS",sans-serif'; const y = Math.max(t.y - (t.leg ? 200 : 58), cam.y - VH / 2 + 130); g.strokeText(s, t.x, y); g.fillStyle = TES_C; g.fillText(s, t.x, y); // no lendário, no topo da luz
}
