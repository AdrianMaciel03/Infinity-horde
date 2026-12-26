'use strict';
/* Partida guardada: quem sai do jogo volta de onde parou, com contagem de 3 segundos antes de a ação recomeçar.
   Guarda herói, armas, poderes, round, inimigos, chefe e itens no chão. Tiros, avisos no chão e o evento do mapa não voltam. */
const RUN_KEY = 'horda-infinita-partida', RUN_V = 1, RUN_EVERY = 5;
let runT = 0, countEnd = 0, countAfter = false;

/* ===== Guardar ===== */
/** Só números, textos e sim/não: referências a inimigos e efeitos ficam de fora. */
const plain = o => Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' || typeof v === 'boolean'));
const tidy = v => Math.round(v * 100) / 100;
function saveRun() {
  runT = RUN_EVERY; if (!P || G.mode === 'over' || G.mode === 'menu' || P.hp <= 0 || !G.round) return;
  const b = G.boss, g = plain(G); delete g.mode;
  const run = {
    v: RUN_V, hero: save.hero, g, dmg: G.dmg, found: G.found, bag: G.bag, pend: G.pend, p: plain(P), cb: P.cb, stats: P.stats, weapons: P.weapons.map(plain), powers: P.powers.map(plain),
    foes: enemies.filter(e => !e.boss && e.hp > 0 && !(e.post?.ruina && !e.post.wake)).map(e => [e.type, tidy(e.x), tidy(e.y), e.elite ? 1 : 0, tidy(e.hp / e.max * 1000)]),
    items: gems.filter(o => !o.got).map(o => [o.k, tidy(o.x), tidy(o.y), o.v]),
    boss: b && b.hp > 0 ? { x: b.x, y: b.y, hp: b.hp / b.max, phase: b.phase, spd: b.spd, name: b.name } : null, arena: b && b.boss.arena ? G.arena : null,
  };
  try { localStorage.setItem(RUN_KEY, JSON.stringify(run)); } catch { /* sem espaço: a partida só não fica guardada */ }
}
function readRun() {
  try { const r = JSON.parse(localStorage.getItem(RUN_KEY)); return r && r.v === RUN_V && HEROES[r.hero] && r.weapons.every(w => WEAPONS[w.id]) && r.foes.every(e => ENEMY[e[0]]) ? r : null; } catch { return null; }
}
function dropRun() { try { localStorage.removeItem(RUN_KEY); } catch { /* sem armazenamento */ } }

/* ===== Voltar ===== */
function loadRun(r) {
  Object.assign(P, r.p, { weapons: r.weapons, powers: r.powers, stats: r.stats || {}, dash: 0, vx: 0, vy: 0, hurt: 0, web: 0, inv: 0, lift: 0, guard: 0 }); if (r.cb) P.cb = r.cb;
  Object.assign(G, r.g, { mode: 'play', dmg: r.dmg, found: r.found, pend: r.pend, stop: 0, slow: 0, fade: 0, evT: Math.max(6, r.g.evT || 0) }); if (r.bag) G.bag = r.bag;
  cam.x = P.x; cam.y = P.y; solidKey = '';
  G.duel = duelFor(G.round); G.theme = THEMES[mapIndex(G.round) % THEMES.length]; prepareBosses();
  if (r.boss) {
    const hurt = G.bossHurt; spawnBoss(); const b = G.boss, { hp, ...rest } = r.boss; Object.assign(b, plain(rest), { hp: b.max * hp, immune: 0, st: 2 }); G.bossHurt = hurt;
    if (b.base) b.name = b.base + ' · Fase ' + b.phase; // o rival pode ter mudado desde que a partida foi guardada
    if (r.arena) G.arena = { ...r.arena };
  }
  for (const [type, x, y, elite, hp] of r.foes) { const e = addEnemy(type, x, y, !!elite); e.hp = e.max * hp / 1000; }
  for (const [k, x, y, v] of r.items) gems.push({ k, x, y, v, pull: false, sp: 0, z: 0, vz: 0, vx: 0, vy: 0, w: 0, vw: 0 });
}
function resumeRun() {
  const r = readRun(); if (!r) { dropRun(); showTitle(); return; }
  $('title').hidden = true; save.hero = r.hero; needHero(r.hero);
  try { play(r); } catch (e) { console.error(e); dropRun(); showTitle(); return; } // partida estragada não prende ninguém
  banner('Round ' + G.round, 'De volta à partida');
  if (G.pend.length) { countAfter = true; openCards(); } else startCount();
}
/** Mostra na tela inicial e no menu que existe uma partida esperando. */
function runButton() {
  const r = readRun(), b = $('btnGo'); b.hidden = !r; $('btnStart').classList.toggle('big', !r); $('btnStart').textContent = r ? 'Nova partida' : 'Jogar';
  if (r) b.innerHTML = `Continuar<small>${HEROES[r.hero].name} · round ${r.g.round} · nível ${r.p.lvl}</small>`;
  $('runWarn').hidden = !r;
}

/* ===== Contagem ===== */
function startCount() { countAfter = false; G.mode = 'conta'; countEnd = performance.now() + 3000; $('count').hidden = false; $('count').dataset.n = ''; }
function stopCount() { $('count').hidden = true; }
/** Chamado a cada quadro. */
function tickRun(dt) {
  if (G.mode === 'conta') {
    const n = Math.ceil((countEnd - performance.now()) / 1000), c = $('count');
    if (n <= 0) { stopCount(); G.mode = 'play'; P.inv = Math.max(P.inv, .5); return; }
    if (c.dataset.n !== String(n)) { c.dataset.n = n; c.innerHTML = `<b>${n}</b>`; snd('click'); }
  } else if (G.mode === 'play' && (runT -= dt) <= 0) saveRun();
}
