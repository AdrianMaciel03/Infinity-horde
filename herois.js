'use strict';
/* Heróis que se desbloqueiam com moedas ou conquistas, e a tela de conquistas. */
const NEW_HEROES = {
  barbaro: { name: 'Bárbaro', weapon: 'machado', desc: 'Machados · +20% dano, +30 vida', cost: 800, apply: p => { p.might += .2; p.maxHp += 30; } },
  sombra: { name: 'Sombra', weapon: 'adagas', desc: 'Adagas · +12% velocidade, +10% crítico, +40% dano crítico', cost: 1500, apply: p => { p.spd *= 1.12; p.crit += .1; p.critD += .4; } },
  engenheiro: { name: 'Engenheiro', weapon: 'torreta', desc: 'Torretas · +30% moedas, +15 armadura, +30 vida', cost: 3000, apply: p => { p.greed += .3; p.armor += 15; p.maxHp += 30; } },
  valquiria: { name: 'Valquíria', weapon: 'lanca', desc: 'Lança · +20% área, +12% vel. de ataque, +30 vida', cost: 5000, apply: p => { p.area += .2; p.haste += .12; p.maxHp += 30; } },
  samurai: { name: 'Samurai', weapon: 'shuriken', desc: 'Estrela Lunar · +10% crítico, +10% vel. de ataque, +20 vida', cost: 7000, apply: p => { p.crit += .1; p.haste += .1; p.maxHp += 20; } },
  gelida: { name: 'Dama do Gelo', weapon: 'gelo', desc: 'Orbe Glacial · +15% área, +10% dano, +20 vida', cost: 10000, apply: p => { p.area += .15; p.might += .1; p.maxHp += 20; } },
  piromante: { name: 'Piromante', weapon: 'meteoro', desc: 'Meteoros · +20% dano, +10% área', conq: 'dragao', apply: p => { p.might += .2; p.area += .1; } },
  anao: { name: 'Anão da Forja', weapon: 'martelo', desc: 'Martelo · +70 vida, +12 armadura', conq: 'colosso', apply: p => { p.maxHp += 70; p.armor += 12; } },
  necromante: { name: 'Necromante', weapon: 'almas', desc: 'Caveiras · +1 projétil em todas as armas', conq: 'ceifador', apply: p => p.multi += 1 },
  druida: { name: 'Druida', weapon: 'espinhos', desc: 'Raízes · +1,5 de vida/s, +25 vida', conq: 'mestre', apply: p => { p.regen += 1.5; p.maxHp += 25; } },
  paladino: { name: 'Paladino', weapon: 'julgamento', desc: 'Luz · +80 vida, +25% dano em chefes', conq: 'terror', apply: p => { p.maxHp += 80; p.slay += .25; } },
  carrasco: { name: 'Carrasco', weapon: 'corrente', desc: 'Correntes · +30% dano, +15% área, +40 vida', conq: 'carrasco', apply: p => { p.might += .3; p.area += .15; p.maxHp += 40; } },
};
let st; // contadores que valem para sempre (save.st)
const hasHero = id => { const h = HEROES[id]; return !!h && (h.conq ? !!save.done[h.conq] : !h.cost || save.heroes.includes(id)); };
/* v = progresso atual; goal = meta; coins = prêmio */
const CONQ = [
  { id: 'sangue', n: 'Primeiro Sangue', d: 'Abata 300 inimigos', i: 'c_gota', c: '#e6eefc', goal: 300, v: () => st.k, coins: 50 },
  { id: 'exterminador', n: 'Exterminador', d: 'Abata 5.000 inimigos', i: 'c_cranios', c: '#ffb37a', goal: 5000, v: () => st.k, coins: 200 },
  { id: 'ceifador', n: 'Ceifador', d: 'Abata 20.000 inimigos', i: 'c_foice', c: '#6dffb0', goal: 20000, v: () => st.k, coins: 500 },
  { id: 'apocalipse', n: 'Apocalipse', d: 'Abata 100.000 inimigos', i: 'c_nuvem', c: '#ff7a2e', goal: 100000, v: () => st.k, coins: 2500 },
  { id: 'cacador', n: 'Caçador de Gigantes', d: 'Derrote 10 chefes', i: 'c_chifres', c: '#ffe27a', goal: 10, v: () => st.boss, coins: 200 },
  { id: 'terror', n: 'Terror dos Chefes', d: 'Derrote 50 chefes', i: 'c_monstro', c: '#ffe98a', goal: 50, v: () => st.boss, coins: 600 },
  { id: 'elites', n: 'Quebra-Elites', d: 'Derrote 150 elites', i: 'c_partida', c: '#ffc93c', goal: 150, v: () => st.elite, coins: 300 },
  { id: 'round10', n: 'Sobrevivente', d: 'Chegue ao round 12', i: 'c_tenda', c: '#a9c4e6', goal: 12, v: () => save.best, coins: 150 },
  { id: 'round20', n: 'Veterano', d: 'Chegue ao round 24, depois do primeiro duelo', i: 'c_medalha', c: '#ffd347', goal: 24, v: () => save.best, coins: 400 },
  { id: 'vitoria', n: 'Queda do Tirano', d: 'Derrote Azgaroth', i: 'coroa', c: '#ffd347', goal: 1, v: () => save.wins || 0, coins: 800 },
  { id: 'carrasco', n: 'O Carrasco', d: 'Derrote Azgaroth 3 vezes', i: 'c_algemas', c: '#b07bff', goal: 3, v: () => save.wins || 0, coins: 1500 },
  { id: 'infinito', n: 'Além do Fim', d: 'Chegue ao round 50', i: 'c_infinito', c: '#b5ffe6', goal: 50, v: () => save.best, coins: 2000 },
  { id: 'forja', n: 'Primeira Forja', d: 'Evolua armas 3 vezes', i: 'c_bigorna', c: '#ffe0a0', goal: 3, v: () => st.evo, coins: 100 },
  { id: 'mestre', n: 'Mestre das Armas', d: 'Evolua 4 armas na mesma partida', i: 'c_espadas', c: '#9be35a', goal: 4, v: () => st.evoRun, coins: 500 },
  { id: 'arsenal', n: 'Arsenal', d: 'Tenha 8 armas na mesma partida', i: 'c_arsenal', c: '#ffd347', goal: 8, v: () => st.arms, coins: 300 },
  { id: 'intocavel', n: 'Intocável', d: 'Vença 3 chefes sem levar dano', i: 'c_intacto', c: '#7ff6ff', goal: 3, v: () => st.perfect, coins: 400 },
  { id: 'lendario', n: 'Dedo de Ouro', d: 'Tenha 3 equipamentos lendários', i: 'c_gema', c: '#ffb62e', goal: 3, v: () => save.items.filter(i => i.r === 3).length, coins: 400 },
  { id: 'rico', n: 'Tesouro Real', d: 'Junte 40.000 moedas ao todo', i: 'c_pilha', c: '#ffd347', goal: 40000, v: () => st.coins, coins: 1000 },
  { id: 'elenco', n: 'Companhia de Heróis', d: 'Tenha 8 heróis', i: 'c_trio', c: '#ffb62e', goal: 8, v: () => Object.keys(HEROES).filter(hasHero).length, coins: 1500 },
  { id: 'irmandade', n: 'Irmandade dos Quinze', d: 'Tenha todos os 15 heróis', i: 'c_uniao', c: '#ff8ad0', goal: 15, v: () => Object.keys(HEROES).filter(hasHero).length, coins: 3000 },
  /* poder especial */
  { id: 'despertar', n: 'Despertar', d: 'Use o especial 10 vezes', i: 'c_centelha', c: '#9fd8ff', goal: 10, v: () => st.sp, coins: 50 },
  { id: 'supremo', n: 'Poder Supremo', d: 'Use o especial 300 vezes', i: 'c_supremo', c: '#ffe98a', goal: 300, v: () => st.sp, coins: 500 },
  { id: 'varredura', n: 'Varredura', d: 'Abata 60 inimigos com um só especial', i: 'c_vassoura', c: '#7dffa8', goal: 60, v: () => st.spBest, coins: 300 },
  { id: 'cataclismo', n: 'Cataclismo', d: 'Abata 140 inimigos com um só especial', i: 'c_vulcao', c: '#ffe9a0', goal: 140, v: () => st.spBest, coins: 1000 },
  /* eventos do mapa */
  { id: 'tesouros', n: 'Caçador de Tesouros', d: 'Abra 25 baús guardados', i: 'c_chave', c: '#ffc24a', goal: 25, v: () => st.evBau, coins: 400 },
  { id: 'meteoros', n: 'Dança dos Meteoros', d: 'Passe por 8 chuvas de meteoros sem ser atingido', i: 'c_cadente', c: '#ff7a3a', goal: 8, v: () => st.evMet, coins: 350 },
  { id: 'fregues', n: 'Bom Freguês', d: 'Compre 40 coisas do mercador', i: 'c_sacola', c: '#7fe0a0', goal: 40, v: () => st.evBuy, coins: 400 },
  /* combinações */
  { id: 'alquimista', n: 'Alquimista', d: 'Descubra 3 combinações de armas', i: 'c_frasco', c: '#8dff4a', goal: 3, v: () => Object.keys(st.cb || {}).length, coins: 150 },
  { id: 'receitas', n: 'Mestre das Misturas', d: 'Descubra as 10 combinações de armas', i: 'c_caldeirao', c: '#ffcf5c', goal: 10, v: () => Object.keys(st.cb || {}).length, coins: 2000 },
  /* chefes */
  { id: 'dragao', n: 'Matador de Dragões', d: 'Derrote o Dragão Carmesim 10 vezes', i: 'c_olhodragao', c: '#ff6a2e', goal: 10, v: () => st.bk.dragon || 0, coins: 300 },
  { id: 'aranha', n: 'Fim da Teia', d: 'Derrote a Rainha Aranha 10 vezes', i: 'c_teia', c: '#ff5fae', goal: 10, v: () => st.bk.spiderQueen || 0, coins: 300 },
  { id: 'lich', n: 'Descanso Eterno', d: 'Derrote o Rei Lich 10 vezes', i: 'c_lapide', c: '#54f0a5', goal: 10, v: () => st.bk.lich || 0, coins: 300 },
  { id: 'colosso', n: 'Quebra-Pedras', d: 'Derrote o Colosso Ancestral 6 vezes', i: 'c_pedra', c: '#ffb04a', goal: 6, v: () => st.bk.colosso || 0, coins: 400 },
  { id: 'hidra', n: 'Três de Uma Vez', d: 'Derrote a Hidra do Pântano 6 vezes', i: 'c_hidra', c: '#9be35a', goal: 6, v: () => st.bk.hidra || 0, coins: 400 },
  { id: 'duelo', n: 'Duelista', d: 'Vença 3 duelos', i: 'c_versus', c: '#b98aff', goal: 3, v: () => Math.max(st.duel || 0, st.bk.vazio || 0), coins: 800 },
  { id: 'abismo', n: 'Encarou o Abismo', d: 'Vença o Olho do Abismo depois do round 30', i: 'c_abismo', c: '#ff7ae8', goal: 1, v: () => st.bk.olho || 0, coins: 3000 },
  { id: 'serafim', n: 'Queda das Seis Asas', d: 'Vença o Serafim Caído depois do round 30', i: 'c_asas', c: '#ffe28a', goal: 1, v: () => st.bk.serafim || 0, coins: 8000 },
  { id: 'lenda', n: 'Lenda Viva', d: 'Derrote Azgaroth 15 vezes', i: 'c_louros', c: '#ff5a4a', goal: 15, v: () => save.wins || 0, coins: 4000 },
  { id: 'campeoes', n: 'Cinco Campeões', d: 'Derrote Azgaroth com 5 heróis diferentes', i: 'c_podio', c: '#9fd8ff', goal: 5, v: () => Object.keys(st.hw).length, coins: 2500 },
  { id: 'relampago', n: 'Sem Conversa', d: 'Derrote um chefe em até 8 segundos', i: 'c_relampago', c: '#8fdcff', goal: 1, v: () => st.fast, coins: 400 },
  { id: 'fio', n: 'Por um Fio', d: 'Derrote um chefe com menos de 10% de vida', i: 'c_porumfio', c: '#ff4a5e', goal: 1, v: () => st.close, coins: 400 },
  /* na mesma partida */
  { id: 'massacre', n: 'Massacre', d: 'Abata 5.000 inimigos em uma partida', i: 'c_garras', c: '#ff7a5a', goal: 5000, v: () => st.kRun, coins: 600 },
  { id: 'maratona', n: 'Maratona', d: 'Sobreviva 20 minutos em uma partida', i: 'c_relogio', c: '#b5ffe6', goal: 20, v: () => Math.floor(st.time / 60), coins: 500 },
  { id: 'nivel50', n: 'Mestre da Guerra', d: 'Alcance o nível 70', i: 'c_divisas', c: '#7fe4ff', goal: 70, v: () => st.lvl, coins: 400 },
  { id: 'afiada', n: 'Fio Perfeito', d: 'Leve uma arma ao nível 22', i: 'c_lamina', c: '#ffd347', goal: 22, v: () => st.wlv, coins: 400 },
  { id: 'feiticeiro', n: 'Grimório Cheio', d: 'Tenha 16 poderes na mesma partida', i: 'c_grimorio', c: '#c79bff', goal: 16, v: () => st.pow, coins: 400 },
  { id: 'sortudo', n: 'Bilhete Premiado', d: 'Tenha 2 poderes lendários na mesma partida', i: 'c_bilhete', c: '#6dff6a', goal: 2, v: () => st.leg, coins: 200 },
  { id: 'firme', n: 'Pés no Chão', d: 'Passe 12 rounds seguidos sem esquivar', i: 'c_pegadas', c: '#d8b48a', goal: 12, v: () => st.firm, coins: 300 },
  /* carreira */
  { id: 'trindade', n: 'Versátil', d: 'Chegue ao round 10 com 5 heróis', i: 'c_cinco', c: '#9be35a', goal: 5, v: () => Object.keys(st.r10).length, coins: 300 },
  { id: 'todos', n: 'Mestre de Todos', d: 'Chegue ao round 10 com os 15 heróis', i: 'c_piramide', c: '#ff8ad0', goal: 15, v: () => Object.keys(st.r10).length, coins: 3000 },
  { id: 'noite', n: 'Filho da Noite', d: 'Abata 6.000 inimigos à noite', i: 'c_noite', c: '#a48cff', goal: 6000, v: () => st.nightK, coins: 400 },
  { id: 'bailarino', n: 'Bailarino', d: 'Esquive 1.500 vezes', i: 'c_giro', c: '#7ff6ff', goal: 1500, v: () => st.dash, coins: 250 },
  { id: 'coracoes', n: 'Coração Valente', d: 'Pegue 150 corações', i: 'c_coracoes', c: '#ff6a7e', goal: 150, v: () => st.hearts, coins: 250 },
  { id: 'arsenalreal', n: 'Vestido para a Guerra', d: 'Use um equipamento em cada espaço', i: 'c_elmo', c: '#a9c4e6', goal: 4, v: () => Object.keys(SLOTS).filter(worn).length, coins: 300 },
  { id: 'investidor', n: 'Investidor', d: 'Compre 50 melhorias permanentes', i: 'c_grafico', c: '#ffd347', goal: 50, v: () => Object.keys(save.ups).reduce((n, id) => n + upTotal(id), 0), coins: 500 },
  { id: 'dedicado', n: 'Dedicação', d: 'Jogue 60 partidas', i: 'c_calendario', c: '#c9d6f2', goal: 60, v: () => st.runs, coins: 500 },
];
const full = n => Math.round(n).toLocaleString('pt-BR');
const heroOf = id => Object.entries(HEROES).find(([, h]) => h.conq === id);
const conqQ = []; let conqT = 0, conqCheck = 0, conqNow = null;
/** Confere metas, paga o prêmio uma única vez e avisa na tela. */
function checkConq() {
  let any = false;
  for (const c of CONQ) if (!save.done[c.id] && c.v() >= c.goal) { save.done[c.id] = 1; save.coins += c.coins; conqQ.push(c); any = true; }
  if (any) store(); return any;
}
/** Tira o aviso da frente de cartas, pausa e telas; se mal apareceu, volta para a fila. */
function hideConq() { if (conqNow) { if (conqT > 1.8) conqQ.unshift(conqNow); $('feat').classList.remove('on'); conqNow = null; } conqT = 0; }
/** Fim da partida: as que ainda não apareceram vão por nome para o resultado (até 4; o resto avisa na próxima partida). */
function lateConq() { hideConq(); const l = conqQ.splice(0, 4); return l.length ? `<br>${ico('trofeu', '#ffd347')} Conquistas: <b>${l.map(c => c.n).join(', ')}</b>` : ''; }
function tickConq(dt) {
  if (G.mode === 'play' && (conqCheck -= dt) <= 0) { conqCheck = 1; noteRun(); checkConq(); }
  conqT -= dt; if (G.mode !== 'play') return hideConq();
  if (conqT > 0) return; conqNow = null; if (!conqQ.length) return;
  const c = conqNow = conqQ.shift(), h = heroOf(c.id), e = $('feat'); conqT = 3.8; snd('evolve');
  e.innerHTML = `${ico(c.i, c.c)}<div><small>${h ? 'Herói desbloqueado: ' + h[1].name + '!' : 'Conquista!'}</small><b>${c.n}</b><span>${c.d} · ${ico('moeda', '#ffd347')} +${fmt(c.coins)}</span></div>`;
  e.classList.remove('on'); void e.offsetWidth; e.classList.add('on');
}
/** Contadores por partida. */
function noteKill(e) {
  st.k++; if (e.elite && !e.boss) st.elite++; if (G.night > .5) st.nightK++; if (P.sp) spec().kill?.();
  if (P.sp || e.src === 'especial') st.spBest = Math.max(st.spBest, ++P.spk);
  cursedSoul(e); if (!e.boss) return;
  st.boss++; if (!G.bossHurt) st.perfect++; if (P.hp < P.maxHp * .1) st.close = 1; if (G.t - G.bossT <= 8) st.fast = 1;
  if (e.boss.final) st.hw[save.hero] = 1; else if (!e.boss.duel || G.round > FINAL_ROUND || e.boss.spr === 'vazio') st.bk[e.boss.spr] = (st.bk[e.boss.spr] || 0) + 1; // o duelo do round 23 é mais fácil
}
/** Começo de round: recordes de herói e rounds sem esquiva. */
function noteRound() { G.bossT = G.t; if (G.round > 1) { G.noDash = (G.noDash || 0) + (G.dashed === st.dash ? 1 : 0); st.firm = Math.max(st.firm, G.noDash); } G.dashed = st.dash; if (G.round >= 10) st.r10[save.hero] = 1; }
function noteRun() { const top = (k, v) => { if (v > st[k]) st[k] = v; }; top('kRun', G.kills); top('time', G.t); top('lvl', P.lvl); top('pow', P.powers.length); top('wlv', Math.max(...P.weapons.map(w => w.lv))); top('leg', P.powers.filter(p => p.rar === 3).length); }
function noteWeapon(evolved) { st.arms = Math.max(st.arms, P.weapons.length); if (evolved) { st.evo++; st.evoRun = Math.max(st.evoRun, P.weapons.filter(w => w.lv >= 8).length); } }

/* ===== Menu ===== */
let askHero = null;
function heroButton([id, h]) {
  const b = document.createElement('button'), own = hasHero(id), c = document.createElement('canvas'), s = HERO_SPR[id], C = h.conq && CONQ.find(o => o.id === h.conq);
  b.className = 'hero' + (save.hero === id ? ' on' : '') + (own ? '' : ' locked'); c.width = c.height = 128; const q = c.getContext('2d'); q.imageSmoothingEnabled = false; if (ART.faces) heroPortrait(q, id); else if (s?.img) q.drawImage(s.img, 0, 0, 128, 128); b.append(c);
  let foot = `<small>${h.desc}</small><small class="sp">${ico('sp_' + id, SPEC[id].c)} ${SPEC[id].n}</small>`; if (own && upTotal(id)) foot += `<small class="ups">Melhorias: ${upTotal(id)}</small>`;
  if (!own && h.cost) foot += `<u class="${save.coins >= h.cost ? '' : 'no'}">${askHero === id ? 'Confirmar compra?' : ico('moeda') + ' ' + full(h.cost)}</u>`;
  if (!own && C) foot += `<u class="no">${ico('cadeado')} ${C.d}<br>${full(Math.min(C.v(), C.goal))} de ${full(C.goal)}</u>`;
  b.insertAdjacentHTML('beforeend', `<b>${h.name}</b>${foot}`);
  b.onclick = () => {
    if (own) { save.hero = id; askHero = null; }
    else if (h.cost && save.coins >= h.cost) { if (askHero !== id) { askHero = id; snd('click'); return showMenu(); } save.coins -= h.cost; save.heroes.push(id); save.hero = id; askHero = null; snd('evolve'); checkConq(); }
    else { snd('close'); if (C) showConq(); return; }
    needHero(save.hero); store(); showMenu();
  };
  return b;
}
function conqBadge() { const n = CONQ.filter(c => save.done[c.id]).length; $('btnConq').innerHTML = `${ico('trofeu', '#ffd347')} Conquistas <b>${n}/${CONQ.length}</b>`; }
function showConq() {
  $('menu').hidden = true; $('conq').hidden = false; $('conqN').textContent = `${CONQ.filter(c => save.done[c.id]).length}/${CONQ.length}`;
  const card = c => { const ok = save.done[c.id], v = Math.min(c.v(), c.goal), h = heroOf(c.id), d = document.createElement('div'); d.className = 'feat' + (ok ? ' ok' : ''); d.style.setProperty('--c', c.c);
    d.innerHTML = `${ico(c.i, ok ? c.c : '#5d6c96')}<div><b>${c.n}</b><small>${c.d}</small><div class="fbar"><i style="width:${ok ? 100 : v / c.goal * 100}%"></i></div><small>${ok ? 'Concluída' : full(v) + ' de ' + full(c.goal)} · ${ico('moeda', '#ffd347')} ${full(c.coins)}${h ? ` · <em>Herói ${h[1].name}</em>` : ''}</small></div>`; return d; };
  const part = c => Math.min(1, c.v() / c.goal), open = CONQ.filter(c => !save.done[c.id]), group = (t, l) => { if (!l.length) return []; const e = document.createElement('h3'); e.textContent = `${t} (${l.length})`; return [e, ...l.map(card)]; };
  $('conqList').replaceChildren(...group('Liberam heróis', open.filter(c => heroOf(c.id))), ...group('Em andamento', open.filter(c => !heroOf(c.id)).sort((a, b) => part(b) - part(a))), ...group('Concluídas', CONQ.filter(c => save.done[c.id])));
}
function setupHerois() {
  /* progresso salvo com defeito: descarta só a parte estragada, para o jogo sempre abrir */
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  save.eq = obj(save.eq); save.done = obj(save.done);
  if (!Array.isArray(save.heroes)) save.heroes = []; if (!Array.isArray(save.items)) save.items = [];
  for (const i of save.items) if (i && Array.isArray(i.a)) i.a = i.a.filter(a => Array.isArray(a) && ATTR[a[0]] && Number.isFinite(a[1]));
  save.items = save.items.filter(i => i && SLOTS[i.s] && [0, 1, 2, 3].includes(i.r) && i.a?.length);
  st = save.st = Object.assign({ k: save.bestKills || 0, boss: Math.floor((save.best || 0) / 5), elite: 0, evo: 0, evoRun: 0, arms: 0, perfect: 0, coins: save.coins || 0, runs: 0, sp: 0, spBest: 0, bk: {}, hw: {}, r10: {}, fast: 0, close: 0, kRun: save.bestKills || 0, time: 0, lvl: 0, pow: 0, wlv: 0, leg: 0, firm: 0, nightK: 0, dash: 0, hearts: 0 }, save.st);
  for (const k of ['bk', 'hw', 'r10', 'cb']) st[k] = obj(st[k]);
  if (!hasHero(save.hero)) save.hero = 'arqueira';
  // até a versão 12 as melhorias valiam para todos: ficam com o herói escolhido agora (save.up não é mais lido)
  const nums = v => Object.fromEntries(Object.entries(obj(v)).filter(([, n]) => Number.isFinite(n) && n > 0));
  if (!save.ups) save.ups = { [save.hero]: nums(save.up) }; save.ups = obj(save.ups); for (const id in save.ups) save.ups[id] = nums(save.ups[id]);
  $('btnConq').onclick = showConq; $('btnConqBack').onclick = () => { $('conq').hidden = true; showMenu(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('conq').hidden) $('btnConqBack').click(); }); checkConq();
}
