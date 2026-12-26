'use strict';
/* Sons dos chefes: rugido (r_), tiro (t_) e golpes (g_). Os de verdade são as gravações em GRAVADO, no fim;
   os feitos por código ficam de reserva, para celular que não abre as gravações.
   BOSS_SND diz o som de cada golpe quando ele acerta o chão; golpe fora da lista usa o som padrão. */

/** Voz grossa que treme: três ondas desafinadas num filtro. rough = tremidas por segundo. */
function growl(t, f0, f1, len, vol, rough = 24, cut = 900) {
  const f = ac.createBiquadFilter(), q = ac.createGain(); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(cut * .5, t); f.frequency.linearRampToValueAtTime(cut, t + len * .25); f.frequency.linearRampToValueAtTime(cut * .3, t + len);
  q.gain.setValueAtTime(0, t); const n = Math.round(len * rough); for (let i = 1; i <= n; i++) { const u = i / n; q.gain.linearRampToValueAtTime(vol * Math.min(1, u * 7) * (1 - u) ** .7 * (i % 2 ? 1 : .4), t + u * len); }
  f.connect(q).connect(sfxBus);
  for (const d of [1, 1.013, .503]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * d * .8, t); o.frequency.linearRampToValueAtTime(f0 * d, t + len * .18); o.frequency.exponentialRampToValueAtTime(f1 * d, t + len); o.connect(f); track(o); o.start(t); o.stop(t + len); }
}
/** Muitos estalinhos: patas, ossos, pedrinhas. */
function rattle(t, n, len, f0, f1, vol) { for (let i = 0; i < n; i++) { const f = rand(f0, f1); noise(t + i / n * len + rand(0, .02), 'bandpass', f, f * .7, .035, vol, 5); } }
const chord = (t, notes, len, vol, type = 'sine') => notes.forEach((f, i) => synth(t + i * .02, f, f * .997, len, type, vol));

Object.assign(MAGIC, {
  /* rugidos: chegada, troca de fase e morte */
  r_dragon: t => { growl(t, 150, 48, 1.5, .5, 26, 1300); swell(t, 'bandpass', 700, 260, [[.2, .7], [.8, .4], [1.5, 0]], 1); },
  r_spiderQueen: t => { growl(t, 620, 260, .9, .16, 42, 4200); swell(t, 'bandpass', 3800, 1900, [[.08, .6], [.4, .35], [.9, 0]], 3); rattle(t + .15, 14, .7, 1800, 4200, .5); },
  r_lich: t => { for (const [d, f] of [[0, 330], [.22, 294], [.44, 247], [.66, 196]]) synth(t + d, f, f * .72, .42, 'triangle', .13); swell(t, 'bandpass', 900, 420, [[.4, .55], [.9, .4], [1.4, 0]], 4); },
  r_colosso: t => { growl(t, 74, 34, 1.5, .5, 13, 520); swell(t, 'lowpass', 420, 120, [[.15, .8], [.7, .6], [1.4, 0]]); rattle(t + .1, 12, 1.1, 500, 1500, .7); },
  r_hidra: t => { for (const [d, f] of [[0, 210], [.2, 262], [.42, 175]]) { growl(t + d, f, f * .45, .7, .2, 30, 1700); swell(t + d, 'highpass', 5200, 3200, [[.08, .22], [.6, 0]]); } },
  r_demon: t => { growl(t, 104, 30, 2, .62, 21, 1000); growl(t + .06, 157, 44, 1.7, .25, 33, 1800); swell(t, 'lowpass', 600, 90, [[.3, .8], [1.1, .5], [2, 0]]); },
  r_vazio: t => { chord(t, [1180, 1770, 2490], 1.1, .05, 'triangle'); noise(t, 'highpass', 5200, 2400, .25, .3); growl(t + .1, 88, 40, 1.4, .4, 17, 600); },
  r_olho: t => { for (let i = 0; i < 7; i++) synth(t + i * .13, i % 2 ? 190 : 300, i % 2 ? 330 : 120, .2, 'sawtooth', .08); growl(t, 66, 40, 1.4, .36, 9, 500); },
  r_serafim: t => { chord(t, [392, 494, 587, 784, 988], 1.7, .065, 'triangle'); swell(t, 'bandpass', 1200, 2600, [[.5, .3], [1.6, 0]], 2); growl(t + .2, 98, 60, 1.3, .16, 8, 500); },
  /* tiros */
  t_fogo: t => { swell(t, 'bandpass', 900, 320, [[.04, .8], [.16, .4], [.36, 0]], .8); synth(t, 170, 60, .22, 'sine', .12); },
  t_teia: t => { swell(t, 'bandpass', 2600, 800, [[.02, .8], [.13, 0]], 2); synth(t + .02, 520, 170, .13, 'triangle', .12); },
  t_alma: t => { synth(t, 620, 250, .42, 'sine', .11); synth(t + .03, 655, 235, .42, 'sine', .09); swell(t, 'bandpass', 1300, 600, [[.1, .4], [.4, 0]], 5); },
  t_pedra: t => { swell(t, 'lowpass', 900, 260, [[.05, .8], [.3, 0]]); rattle(t, 5, .16, 500, 1300, .6); },
  t_acido: t => { swell(t, 'bandpass', 1500, 500, [[.03, .75], [.2, 0]], 2); for (let i = 0; i < 3; i++) synth(t + .04 + i * .05, rand(260, 380), 640, .07, 'sine', .13); },
  t_vazio: t => { synth(t, 90, 330, .24, 'sawtooth', .09); swell(t, 'bandpass', 400, 1500, [[.16, .6], [.26, 0]], 3); },
  t_luz: t => { chord(t, [1568, 2093], .28, .07); noise(t, 'highpass', 6000, 3500, .08, .16); },
  /* golpes */
  g_sopro: t => { swell(t, 'bandpass', 420, 900, [[.08, 1.5], [.4, 1.1], [.75, .9], [1.05, 0]], .6); swell(t, 'lowpass', 260, 120, [[.1, 1], [.7, .7], [1, 0]]); for (let i = 0; i < 8; i++) noise(t + rand(.05, .85), 'highpass', 3600, 2000, .03, .4); },
  g_lava: t => { MAGIC.boom(t); swell(t, 'bandpass', 500, 1300, [[.06, .7], [.4, 0]], .8); },
  g_teia: t => { for (let i = 0; i < 3; i++) swell(t + i * .09, 'bandpass', 3200, 700, [[.02, .85], [.15, 0]], 2.5); synth(t, 300, 900, .22, 'triangle', .1); },
  g_grude: t => { swell(t, 'lowpass', 1500, 300, [[.02, .9], [.1, .2], [.16, .5], [.3, 0]], 3); synth(t, 190, 70, .16, 'sine', .2); },
  g_patas: t => rattle(t, 22, .8, 1600, 4200, .75),
  g_pouso: t => { MAGIC.quake(t); rattle(t + .03, 6, .2, 900, 2600, .6); },
  g_ossos: t => { rattle(t, 8, .3, 900, 2400, .9); swell(t, 'lowpass', 600, 180, [[.04, .7], [.3, 0]]); },
  g_fantasma: t => { MAGIC.t_alma(t); swell(t, 'bandpass', 500, 2000, [[.35, .7], [.5, 0]], 3); },
  g_almas: t => { swell(t, 'bandpass', 1700, 500, [[.04, 1], [.25, .5], [.6, 0]], 2); synth(t, 440, 110, .5, 'sawtooth', .08); synth(t, 466, 116, .5, 'sawtooth', .08); },
  g_rocha: t => { swell(t, 'lowpass', 700, 110, [[.02, 1.3], [.18, .5], [.5, 0]]); synth(t, 90, 32, .35, 'sine', .3); rattle(t + .04, 7, .32, 500, 1700, .8); },
  g_bote: t => { swell(t, 'highpass', 4600, 2600, [[.03, .4], [.22, 0]]); growl(t, 240, 90, .3, .3, 40, 1900); noise(t + .1, 'bandpass', 1900, 700, .06, .9, 3); },
  g_veneno: t => { MAGIC.g_grude(t); MAGIC.e_veneno(t + .08); },
  g_espada: t => { swell(t, 'bandpass', 900, 3400, [[.07, .9], [.2, 0]], 1.5); synth(t + .08, 2350, 2280, .5, 'triangle', .07); synth(t + .08, 3520, 3440, .35, 'triangle', .045); synth(t, 120, 45, .2, 'sine', .18); },
  g_vazio: t => { synth(t, 230, 36, .55, 'sawtooth', .13); swell(t, 'bandpass', 1500, 220, [[.03, 1], [.2, .5], [.55, 0]], 2); },
  g_raio: t => { synth(t, 95, 190, .7, 'sawtooth', .13); synth(t, 97, 285, .7, 'square', .05); swell(t, 'bandpass', 1000, 2600, [[.08, .8], [.7, 0]], 2.5); },
  g_lanca: t => { chord(t, [1175, 1760, 2349], .4, .065); swell(t, 'bandpass', 3200, 900, [[.02, .9], [.2, 0]], 1.5); synth(t, 140, 50, .2, 'sine', .16); },
  g_juizo: t => { chord(t, [196, 294, 392, 587, 1175], 1.5, .1, 'triangle'); MAGIC.quake(t); swell(t, 'highpass', 3000, 1500, [[.05, .4], [.9, 0]]); },
});
const BOSS_SND = {
  dragon: { shot: 't_fogo', call: 'elite', sopro: 'g_sopro', erupcao: 'g_lava' },
  spiderQueen: { shot: 't_teia', call: 'g_patas', teias: 'g_grude', salto: 'g_pouso' },
  lich: { shot: 't_alma', call: 'g_ossos', covas: 'g_ossos', cruz: 'g_almas', sumir: 'g_almas' },
  colosso: { shot: 't_pedra', call: 'elite', abalo: 'g_rocha', pedras: 'g_rocha', rachadura: 'g_rocha' },
  hidra: { shot: 't_acido', call: 'g_patas', bote: 'g_bote', veneno: 'g_veneno' },
  demon: { shot: 't_fogo', call: 'elite', meteors: 'g_lava', cross: 'g_sopro' },
  vazio: { shot: 't_vazio', corte: 'g_espada', giro: 'g_espada', laminas: 'g_espada', sombra: 'g_espada', ondas: 'g_vazio' },
  olho: { shot: 't_vazio', cacada: 'g_vazio', piscar: 'g_vazio', raio: 'g_raio', grade: 'g_raio' },
  serafim: { shot: 't_luz', lancas: 'g_lanca', roda: 'g_raio', julgamento: 'g_juizo' },
};
Object.assign(MAGIC_GAP, { t_fogo: .16, t_teia: .16, t_alma: .2, t_pedra: .18, t_acido: .16, t_vazio: .16, t_luz: .16, g_sopro: .6, g_lava: .1, g_teia: .3, g_grude: .3, g_patas: .5, g_pouso: .3, g_ossos: .12, g_almas: .3, g_fantasma: .3, g_rocha: .12, g_bote: .15, g_veneno: .4, g_espada: .12, g_vazio: .12, g_raio: .4, g_lanca: .12, g_juizo: .6 });
for (const k in BOSS_SND) MAGIC_GAP['r_' + k] = 1;
const roar = (b = G.boss) => { if (b) snd('r_' + b.boss.spr); };
/** Som do golpe k do chefe atual, ou o padrão. */
const bossSnd = (k, or) => snd(BOSS_SND[G.boss?.boss.spr]?.[k] || or);
/* Nivela os sons entre si (1 = como foi feito), para nenhum rugido assustar nem sumir. */
const TRIM = { r_dragon: .45, r_spiderQueen: .9, r_lich: 1.8, r_colosso: .5, r_hidra: .6, r_demon: .42, r_vazio: .5, r_olho: .7, r_serafim: 1.4, t_luz: 2, g_sopro: .7, g_bote: .6, g_juizo: .65, g_patas: 1.4 };
for (const k in TRIM) { const make = MAGIC[k]; MAGIC[k] = t => { const bus = sfxBus, q = ac.createGain(); q.gain.value = TRIM[k]; q.connect(bus); sfxBus = q; make(t); sfxBus = bus; }; }

/* ===== Gravações reais (créditos em CREDITOS.txt) ===== */
Object.assign(GRAVADO, {
  /* elementos */
  e_raio: [['trovao', .75, 1, 0, 2.3], ['trovao', .5, 1.9, 0, .7]], cajado: [['trovao', .74, 1.5, 0, .9]], zap: [['trovao', .9, 2.3, 0, .35]],
  e_fogo: [['fogoA', .6, 1], ['crepita', .4, 1.2, .1, .9]], e_veneno: [['bolhas', .45, 1, 0, .9], ['lodo', .26, .9]],
  e_sombra: [['alma', .21, .45, 0, 1.1], ['grave', .42, 1.3]], e_vento: [['whoosh', .33, .42], ['fogoB', .26, .6, .12]],
  e_luz: [['sino', .35, .5], ['sino', .28, .63, .07], ['sino', .22, .75, .14]],
  quake: [['thud', .6, .5], ['trovao', .4, 1.5, 0, .9]], boom: [['fogoD', .4, .9, 0, .7], ['thud', .55, .7]], snake: [['silvo', .4, 1.1, 0, .6]],
  /* inimigos novos */
  pavio: [['crepita', .5, 1.7, 0, .9], ['silvo', .16, 1.5, 0, .7]], cura: [['alma', .22, 1.5, 0, .6], ['sino', .22, .6, .05]], salto: [['rugeA', .32, 1.35]], queda: [['thud', .5, .8], ['pedras', .2, 1.1, .02]], escudo: [['block', .3, 1.1]],
  /* rugidos: camadas do mesmo bicho em tons diferentes dão tamanho */
  r_dragon: [['rugeB', .74, .62], ['rugeC', .64, .75, .03], ['fogoA', .37, .8, .3]],
  r_spiderQueen: [['grito', .5, .85], ['silvo', .5, .9, .05], ['ronco', .4, 1.4, .1]],
  r_lich: [['alma', .5, .55], ['rugeD', .55, .75, .1], ['sussurro', .4, .6, .2]],
  r_colosso: [['rugeE', .77, .5], ['monstro', .51, .48, .05], ['pedras', .38, .6, .3]],
  r_hidra: [['rugeA', .6, .85], ['rugeA', .5, 1.12, .2], ['rugeA', .55, .68, .42], ['silvo', .35, .8, .1]],
  r_demon: [['rugeA', .68, .48], ['monstro', .68, .45, .05], ['rugeB', .59, .5, .1], ['trovao', .51, .7, 0, 2.2]],
  r_vazio: [['rugeD', .7, .48], ['rugeC', .6, .5, .1], ['draw1', .3, .55]],
  r_olho: [['ronco', .7, .5], ['sussurro', .5, .42, .1], ['grave', .7, .8, .2]],
  r_serafim: [['sino', .45, .3], ['grito', .3, .5, .05], ['rugeD', .55, .62, .1], ['sino', .3, .4, .1]],
  /* tiros */
  t_fogo: [['fogoB', .39, 1.15]], t_alma: [['alma', .4, 1.2, 0, .5]], t_pedra: [['pedra', .55, .85, 0, .5], ['whoosh', .25, .7]],
  t_acido: [['cuspe', .5, .95]], t_vazio: [['magiaA', .35, .75]], t_luz: [['sino', .3, .7, 0, .4], ['whoosh', .2, 1.7]],
  /* golpes */
  g_sopro: [['bola', .82, .95], ['fogoC', .45, .85, .05], ['crepita', .33, 1, .3, 1]], g_lava: [['fogoD', .55, .8], ['thud', .7, .55], ['pedras', .25, .9, .1]],
  g_fantasma: [['alma', .45, .8], ['whoosh', .4, .5]], g_almas: [['grito', .35, .55], ['alma', .5, .65]],
  g_veneno: [['lodo', .7, .75], ['espirro', .4, .9], ['bolhas', .55, .9, .15, .9]], g_bote: [['silvo', .35, 1.3, 0, .3], ['claw', .4, .75], ['bite', .5, .75, .1]],
  g_rocha: [['thud', .75, .55], ['door1', .6, .5, .02], ['pedras', .55, .85, .08]],
  g_vazio: [['magiaA', .44, .5], ['grave', .56, 1.2], ['thud', .32, .5]], g_raio: [['fogoC', .68, 1.7, 0, .7], ['trovao', .75, 2, 0, .7]],
  g_lanca: [['lamina', .5, .8], ['sino', .22, .55], ['thud', .5, .8, .04]], g_juizo: [['sino', .38, .28], ['trovao', .7, .8, 0, 1.8], ['sino', .23, .4, .05]],
});
Object.assign(MAGIC_GAP, { pavio: .25, cura: .5, salto: .3, queda: .15, escudo: .14 });
