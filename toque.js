'use strict';
/* Celular e tablet: textos sem teclado, tela cheia, vibração, lado dos botões e tela sempre acesa. */
const TOUCH = matchMedia('(pointer:coarse)').matches;
document.documentElement.classList.toggle('touch', TOUCH);
const APP = /InfiniteHordeApp/.test(navigator.userAgent); // dentro do aplicativo Android, que já abre em tela cheia
const rootEl = document.documentElement, topDoc = (() => { try { return top.document.documentElement ? top.document : document; } catch { return document; } })(), topEl = topDoc.documentElement; // topDoc: a página de fora, que deixa o jogo deitado
const goFull = !APP && (topEl.requestFullscreen || topEl.webkitRequestFullscreen); // o iPhone não tem tela cheia para sites
const isFull = () => !!(topDoc.fullscreenElement || topDoc.webkitFullscreenElement);
function toggleFull() { try { const r = isFull() ? (topDoc.exitFullscreen || topDoc.webkitExitFullscreen).call(topDoc) : goFull.call(topEl); r?.then?.(() => isFull() && topDoc.defaultView.screen.orientation?.lock?.('landscape')).catch(() => {}); } catch { /* o navegador recusou */ } }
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
/** Margens do entalhe da câmera, medidas pela página de fora. */
function usarMargens() { if (topDoc !== document) (topDoc.defaultView.margens?.() || []).forEach((v, i) => rootEl.style.setProperty('--m' + 'cdbe'[i], v)); }
usarMargens();
/** O direcional nasce onde o dedo toca e fica parado ali: só o botão do meio anda, até a borda. */
const STICK_R = 46;
function moveStick(x, y) {
  let dx = x - stick.x, dy = y - stick.y; const d = Math.hypot(dx, dy);
  if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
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
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) topDoc.addEventListener(ev, touchLabels);
  if (TOUCH) $('keysHelp').innerHTML = '<b>Toque em qualquer lugar</b> e arraste para mover. Os botões do canto são o <b>especial</b> e a <b>esquiva</b>.<br>Os ataques são automáticos.';
  touchLabels();
}
/** Chamado pelo aplicativo quando a versão nova já foi baixada. Se ninguém tocar no botão, ela entra na próxima vez que o jogo abrir. */
function appUpdate() { if ($('load')) return false; const b = $('btnUpdate'); b.hidden = false; b.onclick = () => { b.disabled = true; topDoc.location.href = '/atualizar'; }; return true; }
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
