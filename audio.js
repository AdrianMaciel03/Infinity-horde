'use strict';
/* Som: amostras (sounds.js), magias sintetizadas e música com transição suave. */
let ac, sfxBus, voices = 0, noiseBuf; const lastSnd = {}, samples = {};

function wakeAudio() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6;
      sfxBus = ac.createGain(); sfxBus.connect(comp).connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      decodeAll();
      applyVolume();
    }
    if (ac.state !== 'running') ac.resume(); // o iPhone também usa 'interrupted'
  } catch { /* sem áudio */ }
}
async function decodeAll() {
  try {
    const bin = atob(SOUND_DATA), u = new Uint8Array(bin.length); for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i);
    const all = await ac.decodeAudioData(u.buffer), d = all.getChannelData(0), R = all.sampleRate; let mark = 0; while (mark < R * .45 && Math.abs(d[mark]) < .27) mark++;
    const late = mark - SOUND_MARK * R; for (const k in SOUND_MAP) cutSample(k, d, R, late);
  } catch { for (const k in SOUND_MAP) samples[k] = null; } // formato não suportado: usa o som sintetizado
}
function cutSample(k, all, R, late) {
  const at = Math.max(0, Math.round(SOUND_MAP[k][0] * R + late)), d = all.subarray(at, at + Math.max(64, Math.round(SOUND_MAP[k][1] * R))), buf = ac.createBuffer(1, d.length, R), win = Math.floor(R * .05); buf.getChannelData(0).set(d);
  // nivela pelo trecho mais alto de 50 ms, para nenhum som destoar
  let top = 0, peak = 0; for (const v of d) peak = Math.max(peak, Math.abs(v)); for (let i = 0; i < d.length; i += win) { let s = 0; const e = Math.min(d.length, i + win); for (let j = i; j < e; j++) s += d[j] * d[j]; top = Math.max(top, Math.sqrt(s / win)); }
  samples[k] = { buf, norm: Math.min(clamp(.16 / (top || .16), .25, 5), .7 / (peak || 1)) };
}
function applyVolume() { if (sfxBus) sfxBus.gain.value = save.mute ? 0 : save.vs * save.vs * 1.4; }

/* nome: amostras sorteadas, volume, intervalo mínimo, tom */
const SFX = {
  kill: { s: ['flesh1', 'flesh2'], v: .34, gap: .07 }, bow: { s: ['whoosh'], v: .3, gap: .1, r: 1.8 }, sword: { s: ['slash', 'knife1', 'knife2'], v: .5, gap: .12 },
  disc: { s: ['whoosh'], v: .34, gap: .2, r: .8 }, feather: { s: ['whoosh'], v: .45, gap: .25, r: 2.4 }, chain: { s: ['chain', 'metal'], v: .55, gap: .75, r: 1.1 },
  icecast: { s: ['ice1', 'ice2'], v: .75, gap: .15, r: 1.3 }, flask: { s: ['ice2'], v: .75, gap: .2, r: .7 }, ham: { s: ['thud'], v: .8, gap: .2, r: .7, also: 'quake' },
  dash: { s: ['whoosh'], v: .6, gap: .1, r: 1.15 }, hurt: { s: ['claw', 'bite'], v: .8, gap: .2 }, step: { s: ['step0', 'step1', 'step2', 'step3', 'step4', 'step5'], v: .16, gap: .22 },
  coin: { s: ['coins'], v: .4, gap: .12, r: 1.15 }, heal: { s: ['heal'], v: .5 }, magnet: { s: ['magnet'], v: .5 }, lvl: { s: ['level'], v: .6 }, round: { s: ['round'], v: 1 },
  bossin: { s: ['encounter'], v: .9 }, boss: { s: ['death'], v: 1, also: 'quake' }, elite: { s: ['death'], v: .35, gap: .4, r: 1.4 }, evolve: { s: ['evolve'], v: .8 }, over: { s: ['over'], v: .8, r: .7 },
  click: { s: ['click'], v: .45 }, pick: { s: ['pick'], v: .55 }, deal: { s: ['flip1', 'flip2', 'flip3'], v: .7 }, open: { s: ['open'], v: .4 }, close: { s: ['close'], v: .4 }, buy: { s: ['buy'], v: .7 },
  /* cada arma tem o seu nome: duas com o mesmo nome dividem o intervalo mínimo e uma cala a outra */
  laser: { s: ['ice1'], v: .38, gap: .6, r: .6 }, machado: { s: ['whoosh'], v: .32, gap: .2, r: .65 }, adagas: { s: ['knife1', 'knife2'], v: .4, gap: .2, r: 1.5 }, lanca: { s: ['slash'], v: .5, gap: .12, r: .8 },
  caveiras: { s: ['ice1'], v: .5, gap: .15, r: .75 }, luz: { s: ['ice1'], v: .65, gap: .2, r: .95 }, tornado: { s: ['whoosh'], v: .32, gap: .2, r: .5 }, raizes: { s: ['chop'], v: .34, gap: .15, r: .7 },
  torreta: { s: ['block'], v: .5, gap: .2 }, tiro: { s: ['chop'], v: .38, gap: .12, r: 1.5 },
  /* poderes */
  nova: { s: ['thud'], v: .45, gap: .15, r: 1.15 }, lancas: { s: ['whoosh'], v: .3, gap: .12, r: 1.5 }, vortice: { s: ['whoosh'], v: .3, gap: .25, r: .5 },
  /* inimigos e chefes */
  magia: { s: ['whoosh'], v: .24, gap: .15, r: .6 }, golpe: { s: ['whoosh'], v: .13, gap: .35, r: 1.6 }, investida: { s: ['whoosh'], v: .5, gap: .3, r: .55 },
  aviso: { s: ['whoosh'], v: .2, gap: .35, r: 1.9 }, feixe: { s: ['ice1'], v: .28, gap: .38, r: .5 },
};
/* gravações reais em camadas: [amostra, volume, tom, atraso, duração]. Têm prioridade sobre o som feito por código. */
const steps = (k, n, gap, v, rate) => Array.from({ length: n }, (_, i) => [k + i % 6, v * (.7 + i % 3 * .2), rate * (1 + i % 4 * .07), i * gap]);
const GRAVADO = {
  e_gelo: [['glass2', .55, 1.25], ['glass4', .4, 1.6, .07], ['glass5', .3, 1.9, .15]], e_sangue: [['flesh1', .6, .8], ['flesh2', .45, .65, .13]],
  t_teia: [['cloth1', .45, 1.5]], g_teia: [['cloth3', .7, 1.15], ['cloth4', .55, 1.4, .09], ['creak2', .25, 1.7, .05]], g_grude: [['leather', .7, .8], ['flesh2', .45, .6, .06]],
  g_patas: steps('step', 14, .055, .45, 2.1), g_pouso: [['thud', .8, .65], ['door1', .6, .6, .02], ['step2', .4, 1.4, .12]],
  g_ossos: [['chop', .5, 1.5], ['book2', .5, 1.6, .07], ['chop', .4, 1.9, .14], ['step3', .4, 1.7, .2]],
  t_pedra: [['door4', .4, .75], ['step1', .35, .8, .05]], g_rocha: [['thud', .75, .55], ['door1', .7, .5, .02], ['book2', .45, .7, .13], ['step4', .45, .7, .22]],
  g_bote: [['claw', .42, .75], ['bite', .5, .75, .1]], g_espada: [['draw1', .5, 1.2], ['slash', .65, .85, .03], ['pot2', .16, 1.5, .08]],
};
const LATE = { knife1: .15, knife2: .15, slash: .05 }; // o golpe destas amostras demora: pula o começo
let gemStreak = 0, gemLast = 0;
function snd(name, ...tone) {
  if (!ac || save.mute || voices > (TOUCH ? 40 : 64)) return;
  const t = ac.currentTime, d = SFX[name], gap = d?.gap ?? MAGIC_GAP[name] ?? tone[5] ?? .06;
  if (t - (lastSnd[name] ?? -9) < gap) return; lastSnd[name] = t;
  if (name === 'xp') { // cristais em sequência sobem de tom
    gemStreak = t - gemLast < .45 ? Math.min(gemStreak + 1, 14) : 0; gemLast = t;
    if (samples.gem) return playSample('gem', .2, 2 ** (gemStreak / 12));
  }
  if (GRAVADO[name]?.every(l => samples[l[0]])) { const r = rand(.93, 1.07); for (const [k, v, rate = 1, wait = 0, len] of GRAVADO[name]) playSample(k, v, rate * r, wait, len); return; }
  if (MAGIC[name]) return MAGIC[name](t);
  if (d) { const k = pick(d.s); if (d.also) snd(d.also); if (samples[k]) return playSample(k, d.v, (d.r || 1) * rand(.93, 1.07)); }
  if (typeof tone[0] === 'number') synth(t, ...tone);
  else if (d?.s.every(k => samples[k] === null)) noise(t, 'bandpass', 1100, 420, .12, .16); // nenhuma gravação abriu: um toque curto no lugar
}
function track(node) { voices++; node.onended = () => voices--; }
function playSample(k, v, rate, wait = 0, len) {
  const b = ac.createBufferSource(), q = ac.createGain(); b.buffer = samples[k].buf; b.playbackRate.value = rate; q.gain.value = v * samples[k].norm;
  b.connect(q).connect(sfxBus); track(b); const t = ac.currentTime + wait; b.start(t, LATE[k] || 0);
  if (len) { q.gain.setValueAtTime(q.gain.value, t + len * .5); q.gain.linearRampToValueAtTime(0, t + len); b.stop(t + len); } // corta com suavidade
}
function synth(t, f0, f1, dur, type = 'square', vol = .04) {
  const o = ac.createOscillator(), q = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  q.gain.setValueAtTime(vol, t); q.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(q).connect(sfxBus); track(o); o.start(t); o.stop(t + dur);
}
function noise(t, type, f0, f1, dur, vol, res = 1) {
  const b = ac.createBufferSource(), f = ac.createBiquadFilter(), q = ac.createGain(); b.buffer = noiseBuf; b.loop = true;
  f.type = type; f.Q.value = res; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  q.gain.setValueAtTime(vol, t); q.gain.exponentialRampToValueAtTime(.0001, t + dur);
  b.connect(f).connect(q).connect(sfxBus); track(b); b.start(t, Math.random() * .5); b.stop(t + dur);
}
const MAGIC = {
  boom: t => { noise(t, 'lowpass', rand(900, 1400), 90, .38, .2); synth(t, rand(110, 140), 34, .3, 'sine', .22); noise(t, 'bandpass', 1700, 420, .16, .1); },
  quake: t => { noise(t, 'lowpass', 500, 50, .6, .3); synth(t, 80, 26, .5, 'sine', .35); },
  zap: t => { noise(t, 'highpass', 5000, 1500, .1, .5); synth(t, rand(1300, 1700), 130, .14, 'sawtooth', .22); noise(t + .06, 'bandpass', 3500, 900, .16, .4, 3); },
  snake: t => { noise(t, 'bandpass', 400, 2800, .4, 2, 3); synth(t, 110, 480, .32, 'sawtooth', .17); },
};

/* ===== Som de cada elemento ===== */
/** Ruído que cresce e some: env = [[segundo, volume], ...], do começo ao fim. */
function swell(t, type, f0, f1, env, res = 1) {
  const b = ac.createBufferSource(), f = ac.createBiquadFilter(), q = ac.createGain(), end = env.at(-1)[0]; b.buffer = noiseBuf; b.loop = true;
  f.type = type; f.Q.value = res; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + end);
  q.gain.setValueAtTime(0, t); for (const [s, v] of env) q.gain.linearRampToValueAtTime(v, t + s);
  b.connect(f).connect(q).connect(sfxBus); track(b); b.start(t, Math.random() * .5); b.stop(t + end);
}
/** Trovão: o estalo do raio e depois o ronco que rola e vai sumindo. */
function thunder(t, k, len) {
  noise(t, 'highpass', 4200, 1200, .09, .5 * k); noise(t + .04, 'bandpass', 2400, 420, .2, .8 * k);
  swell(t + .05, 'lowpass', 750, 130, [[.04, 1.1 * k], [.17 * len, .4 * k], [.3 * len, .95 * k], [.48 * len, .35 * k], [.62 * len, .6 * k], [len, 0]]);
  synth(t + .03, 78, 30, .6 * len, 'sine', .3 * k);
}
Object.assign(MAGIC, {
  cajado: t => thunder(t, .55, .55),
  e_raio: t => thunder(t, 1, 1.5),
  e_fogo: t => { swell(t, 'bandpass', 380, 1500, [[.12, .75], [.3, .4], [.6, 0]], .8); for (let i = 0; i < 5; i++) noise(t + .1 + Math.random() * .42, 'highpass', 3800, 2200, .025, .4); },
  e_gelo: t => { [2093, 2794, 3520, 4186].forEach((q, i) => synth(t + i * .045, q * rand(.98, 1.02), q * .99, .3, 'sine', .07)); noise(t, 'highpass', 6500, 3500, .14, .22); },
  e_veneno: t => { for (let i = 0; i < 6; i++) { const q = rand(170, 330); synth(t + i * .07 + rand(0, .03), q, q * 2.3, .085, 'sine', .17); } swell(t, 'bandpass', 900, 500, [[.1, .22], [.5, 0]], 2); },
  e_sombra: t => { synth(t, 150, 46, .7, 'sawtooth', .075); synth(t, 159, 49, .7, 'sawtooth', .075); swell(t, 'bandpass', 260, 900, [[.4, .6], [.62, 0]], 2.5); },
  e_sangue: t => { swell(t, 'lowpass', 1300, 220, [[.02, .7], [.09, .15], [.14, .55], [.3, 0]], 2); synth(t, 120, 50, .16, 'sine', .22); synth(t + .13, 105, 45, .18, 'sine', .18); },
  e_vento: t => { swell(t, 'bandpass', 480, 1700, [[.25, .9], [.4, .55], [.6, .7], [.95, 0]], 2.2); },
  e_luz: t => { [784, 988, 1175, 1568].forEach((q, i) => synth(t + i * .035, q, q * .999, .6 - i * .06, 'sine', .075)); },
});
const MAGIC_GAP = { cajado: .3, e_raio: .8, e_fogo: .35, e_gelo: .3, e_veneno: .35, e_sombra: .4, e_sangue: .3, e_vento: .45, e_luz: .4 }; // muitos poderes juntos não viram barulheira

/* ===== Música ===== */
// volume de cada faixa, para todas soarem parecidas
const TRACKS = { abertura: .32, temporal: .5, mapa1: .3, mapa2: .26, mapa3: .58, mapa4: .24, mapa5: .145, mapa6: .26, dragao1: .56, dragao2: .46, aranha1: .42, aranha2: .36, lich1: .42, lich2: .47, final1: .6, final2: .38, final3: .4 }, players = {};
const MAP_TRACK = ['mapa1', 'mapa2', 'mapa3', 'mapa4', 'mapa5', 'mapa6']; // uma por mapa, de 5 em 5 rounds
const BOSS_TRACK = { dragon: ['dragao1', 'dragao2'], spiderQueen: ['aranha1', 'aranha2'], lich: ['lich1', 'lich2'], colosso: ['dragao1', 'dragao2'], hidra: ['aranha1', 'aranha2'],
  vazio: ['lich1', 'lich2', 'final3'], olho: ['aranha1', 'aranha2', 'final2'], serafim: ['final1', 'final2', 'final3'], demon: ['final1', 'final2', 'final3'] };
/** Chefes comuns trocam de música com metade da vida; o chefe final, a cada fase. */
const bossPart = b => b.boss.arena ? b.phase - 1 : b.hp < b.max / 2 ? 1 : 0;
const player = k => { if (!players[k]) { const a = players[k] = new Audio(`music/${k}.mp3`); a.loop = true; a.preload = 'auto'; a.level = 0; } return players[k]; };
function wantedTrack() {
  if (G.mode === 'over') return null;
  if (P && G.boss) return BOSS_TRACK[G.boss.boss.spr][bossPart(G.boss)];
  return P ? MAP_TRACK[mapIndex(G.round) % MAP_TRACK.length] : 'abertura';
}
/** Chuva e trovões por baixo de qualquer música: mais fortes quando chove no mapa, mais baixos contra os chefes. */
const storm = () => P && G.boss ? .6 : .75 + (P && sky.k === 'chuva' ? .25 * sky.a : 0);
// o iPhone ignora o volume das músicas: lá elas passam pelo mesmo caminho dos efeitos, que obedece
const FIXED_VOL = (() => { try { const a = new Audio(); a.volume = .5; return a.volume !== .5; } catch { return false; } })();
function setVol(a, v) {
  if (!FIXED_VOL) { a.volume = v; return; }
  if (!a.knob) { a.knob = ac.createGain(); a.knob.gain.value = 0; ac.createMediaElementSource(a).connect(a.knob).connect(ac.destination); }
  a.knob.gain.value = v;
}
/** Chamado a cada quadro: aproxima cada faixa do volume desejado e pausa as que silenciaram. */
function updateMusic(dt) {
  if (!ac) return;
  const want = wantedTrack(), quiet = G.mode === 'play' ? 1 : G.mode === 'menu' ? .55 : .4;
  if (want) { player(want); player('temporal'); }
  if (P && G.boss) { const next = BOSS_TRACK[G.boss.boss.spr][bossPart(G.boss) + 1]; if (next) player(next); } // já deixa a próxima carregada
  for (const k in players) {
    const a = players[k], goal = k === want ? quiet : want && k === 'temporal' ? quiet * storm() : 0; a.level += clamp(goal - a.level, -dt * 1.1, dt * .8);
    setVol(a, clamp(save.mute ? 0 : a.level * save.vm * save.vm * TRACKS[k] * 1.6, 0, 1));
    if (a.level <= 0 && !a.paused) { a.pause(); a.currentTime = 0; }
    else if (goal > 0 && a.paused && !a.trying && !document.hidden) { a.trying = true; a.play().catch(() => {}).finally(() => setTimeout(() => a.trying = false, 500)); }
  }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) for (const k in players) players[k].pause(); });
for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, wakeAudio, { capture: true });
addEventListener('click', e => { const b = e.target.closest?.('button'); if (b && !b.dataset.snd) snd('click'); });

/* ===== Controles de volume (configurações e pausa) ===== */
function setupVolume() {
  for (const box of document.querySelectorAll('.vol')) {
    box.innerHTML = `<label>Música <input type="range" min="0" max="100" data-v="vm"></label><label>Efeitos <input type="range" min="0" max="100" data-v="vs"></label>`;
    for (const i of box.querySelectorAll('input')) i.oninput = () => { save[i.dataset.v] = i.value / 100; if (save.mute) toggleMute(); applyVolume(); syncVolume(); store(); if (i.dataset.v === 'vs') snd('click'); };
  }
  syncVolume();
}
function syncVolume() { for (const i of document.querySelectorAll('.vol input')) i.value = save[i.dataset.v] * 100; }
