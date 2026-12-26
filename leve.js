'use strict';
/* Prepara antes da hora o que faria o jogo travar por um instante: o chão do próximo mapa e as cores de fumaça, manchas e golpes.
   No menu e nas pausas faz uma textura por quadro; durante a luta, só uma linha do próximo mapa por vez. */
const FILA = [];
function encheFila() {
  const fumaca = new Set([...Object.values(SMOKE_C), '#77706a', '#6b625c', '#9a8f7d', '#b8ab95', '#8d8378', '#5b3a86', '#86c24a', RED]);
  for (const c of fumaca) if (c) for (let v = 0; v < 4; v++) FILA.push(() => smokeTex(c, v));
  for (const c of new Set([...Object.values(SCORCH_C), '#1c1310'])) if (c) for (let i = 0; i < 3; i++) FILA.push(() => { if ((blotCache[c]?.length || 0) < 3) blot(c); });
  for (const c of [RED, BLOOD.spider, BLOOD.frostSpider, '#5e0f14']) for (let i = 0; i < 5; i++) FILA.push(() => { if ((poolCache[c]?.length || 0) < 5) poolTex(c); });
  FILA.push(() => tinted('slash', '#3a0f2a'), () => tinted('slash', '#ffe98a'));
  for (const c of new Set([WEAPONS.martelo?.c, ...Object.values(ELEM).map(e => e.c)])) if (c) FILA.push(() => tinted('ring', c));
}
function adianta() {
  if (G.mode !== 'play') { FILA.shift()?.(); return; }
  const s = HERO_SPR[save.hero]; if (s?.sheet && whiteOf !== s) { heroWhite(s); return; }
  const T = THEMES[(mapIndex(G.round) + 1) % THEMES.length], k = SCENE[T.name].patch;
  if (!T.ground) T.ground = groundJob(T).passo(1) || undefined; else if (!TEX['patch' + k]) TEX['patch' + k] = patchJob(k).passo(1) || undefined; else if (!T.tufts) tuftSheet(T);
}
/** Com a partida parada (pausa, cartas, loja, fim) a cena não muda: basta redesenhar de vez em quando. O celular esquenta menos. */
let parado = 0, refaz = true;
function cenaParada() {
  if (!P || G.mode === 'play' || G.mode === 'conta' || refaz) { refaz = false; parado = 0; return false; }
  return ++parado % 6 !== 0;
}
