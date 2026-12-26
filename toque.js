'use strict';
/* Celular e tablet: textos sem teclado, tela cheia, vibração, lado dos botões e tela sempre acesa. */
const TOUCH = matchMedia('(pointer:coarse)').matches;
document.documentElement.classList.toggle('touch', TOUCH);
const APP = /InfiniteHordeApp/.test(navigator.userAgent); // dentro do aplicativo Android, que já abre em tela cheia
const rootEl = document.documentElement, goFull = !APP && (rootEl.requestFullscreen || rootEl.webkitRequestFullscreen); // o iPhone não tem tela cheia para sites
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function toggleFull() { try { const r = isFull() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : goFull.call(rootEl); r?.catch?.(() => {}); } catch { /* o navegador recusou */ } }
function buzz(ms) { if (TOUCH && save.vib !== false) navigator.vibrate?.(ms); }
let awake = null, asking = false;
/** Impede a tela de apagar durante a partida, onde o navegador permite. */
async function keepAwake() {
  if (!TOUCH || awake || asking) return; asking = true;
  try { const w = await navigator.wakeLock?.request('screen'); if (w) { awake = w; w.addEventListener('release', () => { if (awake === w) awake = null; }); if (!P) letSleep(); } } catch { /* o navegador recusou */ }
  asking = false;
}
function letSleep() { awake?.release().catch(() => {}); awake = null; }
// o navegador solta a trava ao sair da página: pede de novo na volta
document.addEventListener('visibilitychange', () => { if (!document.hidden && P && G.mode !== 'over') keepAwake(); });
/** O centro do direcional acompanha o dedo quando ele passa do limite, então mudar de direção é imediato. */
const STICK_R = 46;
function moveStick(x, y) {
  let dx = x - stick.x, dy = y - stick.y; const d = Math.hypot(dx, dy);
  if (d > STICK_R) { const k = (d - STICK_R) / d; stick.x += dx * k; stick.y += dy * k; dx -= dx * k; dy -= dy * k; }
  stick.dx = dx / STICK_R; stick.dy = dy / STICK_R;
}
function touchLabels() {
  $('btnSide').innerHTML = `${ico('esquiva')} Botões: ${save.left ? 'esquerda' : 'direita'}`; $('btnVib').innerHTML = `${ico('sp_barbaro')} Vibração: ${save.vib === false ? 'desligada' : 'ligada'}`;
  rootEl.classList.toggle('lefty', !!save.left);
  for (const b of document.querySelectorAll('.full')) b.textContent = isFull() ? 'Sair da tela cheia' : 'Tela cheia';
}
function setupToque() {
  for (const b of document.querySelectorAll('.full')) { b.hidden = !TOUCH || !goFull; b.onclick = toggleFull; }
  $('btnSide').hidden = !TOUCH; $('btnVib').hidden = !TOUCH || !navigator.vibrate;
  $('btnSide').onclick = () => { save.left = !save.left; store(); touchLabels(); };
  $('btnVib').onclick = () => { save.vib = save.vib === false; store(); touchLabels(); buzz(40); };
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, touchLabels);
  if (TOUCH) $('keysHelp').innerHTML = '<b>Arraste o dedo</b> em qualquer lugar para mover. Os botões do canto são o <b>especial</b> e a <b>esquiva</b>.<br>Os ataques são automáticos.';
  touchLabels();
}
/** Chamado pelo aplicativo quando a versão nova já foi baixada. Se ninguém tocar no botão, ela entra na próxima vez que o jogo abrir. */
function appUpdate() { if ($('load')) return false; const b = $('btnUpdate'); b.hidden = false; b.onclick = () => { b.disabled = true; location.href = '/atualizar'; }; return true; }
/** Mostra o número da versão nas configurações. */
if (location.protocol !== 'file:') fetch('versao.txt').then(r => r.ok ? r.text() : '').then(t => { const v = /^versao (\d+)/m.exec(t); if (v) document.getElementById('ver').textContent = 'Versão ' + v[1]; }).catch(() => {});
/** Botão voltar do Android: pausa a partida ou fecha a tela aberta. Devolve false na tela inicial, e aí o aplicativo sai. */
function appBack() {
  const open = id => $(id)?.hidden === false;
  if (open('load') || open('title')) return false;
  if (G.mode === 'play' || G.mode === 'conta') { setPause(true); return true; }
  for (const [box, btn] of [['conq', 'btnConqBack'], ['combos', 'btnComboBack'], ['gear', 'btnGearBack'], ['config', 'btnConfigBack'], ['pause', 'btnResume'], ['over', 'btnMenu'], ['menu', 'btnTitle']]) if (open(box)) { $(btn).click(); return true; }
  return true; // cartas, loja e vitória pedem uma escolha
}
