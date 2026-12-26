'use strict';
/* Clima: chuva, neve e cinzas. É só visual (e o som da chuva): não muda dano nem velocidade.
   Cada mapa diz o seu em THEMES: sky = { k: tipo, a: força, from: a partir de qual dos 5 rounds }.
   Tudo é desenhado por baixo dos tiros inimigos, para eles nunca ficarem escondidos. */
const sky = { g: null, theme: null, k: null, a: 0 };
const SKY_N = 260, SKY_RND = Array.from({ length: SKY_N }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
const SKY_TINT = { chuva: ['#16233f', .2], neve: ['#ffffff', .09], cinzas: ['#1c1210', .2] };
const wrapTo = (v, m) => ((v % m) + m) % m;

function updateWeather(dt) {
  const s = G.theme?.sky, goal = s && (G.round - 1) % 5 >= s.from ? s.a : 0;
  if (sky.g !== G || sky.theme !== G.theme) { sky.g = G; sky.theme = G.theme; sky.k = s?.k; sky.a = goal; } // mapa novo: já começa com o clima dele
  sky.a += clamp(goal - sky.a, -dt * .2, dt * .2);
}
const skyCount = n => Math.min(SKY_N, Math.round(n * sky.a * quality * (calm ? .4 : 1) * clamp(VW * VH / 7e5, .5, 1.4)));
/** Chama f(x, y, sorteio, i) para cada partícula; vx e vy são a velocidade, par o quanto ela acompanha o chão. */
function skyEach(n, vx, vy, par, f) {
  const w = VW + 80, h = VH + 80, x0 = cam.x - VW / 2 - 40, y0 = cam.y - VH / 2 - 40;
  for (let i = 0; i < n; i++) {
    const r = SKY_RND[i], v = .75 + r[2] * .5;
    f(x0 + wrapTo(r[0] * w + vx * v * G.t - cam.x * par, w), y0 + wrapTo(r[1] * h + vy * v * G.t - cam.y * par, h), r, i);
  }
}
/** Respingos da chuva: ficam no chão, debaixo dos personagens. */
function drawSplashes() {
  if (sky.k !== 'chuva' || sky.a < .02) return;
  const w = VW + 80, h = VH + 80, x0 = cam.x - VW / 2 - 40, y0 = cam.y - VH / 2 - 40, n = skyCount(90);
  g.strokeStyle = '#cfe4ff'; g.lineWidth = 1.5;
  for (let i = 0; i < n; i++) {
    const r = SKY_RND[i], p = G.t * (1.8 + r[2]) + r[3] * 9, k = Math.floor(p), u = p - k; if (u > .6) continue;
    const x = x0 + wrapTo((r[0] + k * .618) % 1 * w - cam.x, w), y = y0 + wrapTo((r[1] + k * .414) % 1 * h - cam.y, h), q = u / .6;
    g.globalAlpha = (1 - q) * .55; g.beginPath(); g.ellipse(x, y, 2 + q * 8, 1 + q * 3.5, 0, 0, TAU); g.stroke();
  }
  g.globalAlpha = 1;
}
function drawWeather() {
  if (!sky.k || sky.a < .02) return;
  const [c, a] = SKY_TINT[sky.k]; g.save(); g.globalCompositeOperation = 'source-over';
  g.globalAlpha = a * sky.a; g.fillStyle = c; g.fillRect(cam.x - VW / 2 - 20, cam.y - VH / 2 - 20, VW + 40, VH + 40);
  if (sky.k === 'chuva') {
    g.strokeStyle = '#d3e6ff'; g.lineCap = 'round';
    for (const [n, sp, len, w, al] of [[190, 820, 17, 1.1, .3], [80, 1150, 30, 1.8, .42]]) { // longe e perto
      g.globalAlpha = al; g.lineWidth = w; g.beginPath();
      skyEach(skyCount(n), -sp * .2, sp, 1, (x, y) => { g.moveTo(x, y); g.lineTo(x + len * .2, y - len); }); g.stroke();
    }
  } else if (sky.k === 'neve') {
    g.fillStyle = '#ffffff';
    skyEach(skyCount(230), -34, 62, 1, (x, y, r, i) => {
      const z = 1.6 + r[3] ** 3 * 4.4; x += Math.sin(G.t * (.7 + r[2]) + i) * 16;
      g.globalAlpha = .6 + r[2] * .35; g.beginPath(); g.arc(x, y, z, 0, TAU); g.fill();
    });
  } else {
    skyEach(skyCount(170), 26, 40, 1, (x, y, r, i) => { // flocos de cinza rodopiando
      const z = 2 + r[3] ** 2 * 5, b = G.t * (1 + r[2] * 2) + i; x += Math.sin(b * .6) * 20;
      g.globalAlpha = .4 + r[2] * .35; g.fillStyle = i % 3 ? '#a49b98' : '#5c5250';
      g.beginPath(); g.ellipse(x, y, z, z * (.25 + .6 * Math.abs(Math.cos(b))), b * .5, 0, TAU); g.fill();
    });
    g.globalCompositeOperation = 'lighter';
    skyEach(skyCount(34), 30, -58, 1, (x, y, r, i) => { g.globalAlpha = .45 + .35 * Math.sin(G.t * 5 + i); lit('#ff7a2e', x + Math.sin(G.t * 1.6 + i) * 14, y, 5 + r[3] * 5); }); // brasas subindo
  }
  g.restore();
}

/* Som da chuva: um chiado suave e contínuo, no volume dos efeitos. */
let rainGain;
function updateRainSound() {
  if (!ac) return;
  const goal = G.mode === 'play' && !document.hidden && sky.k === 'chuva' ? sky.a * .045 : 0;
  if (!rainGain) {
    if (!goal) return;
    const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), lo = ac.createBiquadFilter(), hi = ac.createBiquadFilter(); s.buffer = b; s.loop = true;
    lo.type = 'lowpass'; lo.frequency.value = 3800; hi.type = 'highpass'; hi.frequency.value = 450;
    rainGain = ac.createGain(); rainGain.gain.value = 0; s.connect(lo).connect(hi).connect(rainGain).connect(sfxBus); s.start();
  }
  rainGain.gain.setTargetAtTime(goal, ac.currentTime, .3);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) updateRainSound(); });
