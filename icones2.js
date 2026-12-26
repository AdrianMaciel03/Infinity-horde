'use strict';
/* Ícones desenhados para este jogo, em 512 x 512: um para cada conquista, missão, forma de poder e botão que antes repetia o de outra coisa.
   Tudo é feito de formas simples. As peças giram no mesmo sentido e se somam; com "furo" giram ao contrário e abrem um buraco. */
{
  const n = v => Math.round(v), PI2 = Math.PI * 2;
  /** Polígono, sempre no sentido certo, seja qual for a ordem dos pontos. */
  const poly = (p, furo) => { let a = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); if (a > 0 === !!furo) p = [...p].reverse(); return 'M' + p.map(q => n(q[0]) + ' ' + n(q[1])).join('L') + 'z'; };
  const pol = (...p) => poly(p), furo = (...p) => poly(p, true);
  const ret = (x, y, w, h, r = 0, fu) => fu ? `M${x + r} ${y}A${r} ${r} 0 0 0 ${x} ${y + r}V${y + h - r}A${r} ${r} 0 0 0 ${x + r} ${y + h}H${x + w - r}A${r} ${r} 0 0 0 ${x + w} ${y + h - r}V${y + r}A${r} ${r} 0 0 0 ${x + w - r} ${y}z` : `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}z`;
  const disco = (x, y, r, fu) => `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 ${fu ? 0 : 1} ${r * 2} 0a${r} ${r} 0 1 ${fu ? 0 : 1} ${-r * 2} 0z`;
  const anel = (x, y, r, q) => disco(x, y, r) + disco(x, y, q, true);
  const linha = (x1, y1, x2, y2, w) => { const l = Math.hypot(x2 - x1, y2 - y1) || 1, a = (y1 - y2) / l * w / 2, b = (x2 - x1) / l * w / 2; return pol([x1 + a, y1 + b], [x1 - a, y1 - b], [x2 - a, y2 - b], [x2 + a, y2 + b]); };
  const traco = (p, w) => p.slice(1).map((q, i) => linha(...p[i], ...q, w)).join('') + p.map(q => disco(...q, n(w / 2))).join('');
  const curva = (f, k, w) => traco(Array.from({ length: k + 1 }, (_, i) => f(i / k)), w);
  const roda = (k, f, g0 = 0) => Array.from({ length: k }, (_, i) => { const t = i / k * PI2 + g0, c = Math.cos(t), s = Math.sin(t); return f((x, y) => [256 + x * c - y * s, 256 + x * s + y * c], i); }).join('');
  const est = (x, y, R, r, k = 5, fu) => poly(Array.from({ length: k * 2 }, (_, i) => { const a = i / k * Math.PI - Math.PI / 2, d = i % 2 ? r : R; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; }), fu);
  const elip = (x, y, a, b, g = 0, fu) => poly(Array.from({ length: 28 }, (_, i) => { const t = i / 28 * PI2, u = Math.cos(t) * a, v = Math.sin(t) * b; return [x + u * Math.cos(g) - v * Math.sin(g), y + u * Math.sin(g) + v * Math.cos(g)]; }), fu);
  const cor = (x, y, s, fu) => poly(Array.from({ length: 32 }, (_, i) => { const t = i / 32 * PI2; return [x + s * Math.sin(t) ** 3, y - s * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; }), fu);
  /** Folha de (x1, y1) a (x2, y2), com "w" de largura; "c" entorta para um lado. */
  const folha = (x1, y1, x2, y2, w, c = 0) => { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, lado = m => Array.from({ length: 11 }, (_, i) => { const t = i / 10, h = Math.sin(t * Math.PI) * (c + m * w / 2); return [x1 + dx * t + nx * h, y1 + dy * t + ny * h]; }); return poly([...lado(1), ...lado(-1).reverse()]); };
  const gota = (x, y, s) => `M${n(x)} ${n(y - s)}C${n(x + .35 * s)} ${n(y - .4 * s)} ${n(x + .7 * s)} ${n(y)} ${n(x + .7 * s)} ${n(y + .3 * s)}A${n(.7 * s)} ${n(.7 * s)} 0 0 1 ${n(x - .7 * s)} ${n(y + .3 * s)}C${n(x - .7 * s)} ${n(y)} ${n(x - .35 * s)} ${n(y - .4 * s)} ${n(x)} ${n(y - s)}z`;
  const cranio = (x, y, s) => disco(x, y, s) + ret(x - s * .55, y + s * .6, s * 1.1, s * .75, s * .15) + disco(x - s * .4, y + s * .05, n(s * .26), true) + disco(x + s * .4, y + s * .05, n(s * .26), true) + furo([x, y + s * .3], [x + s * .13, y + s * .55], [x - s * .13, y + s * .55]);
  const gente = (x, y, s) => disco(x, y - .5 * s, n(.3 * s)) + `M${n(x - .5 * s)} ${n(y + .7 * s)}V${n(y + .35 * s)}A${n(.5 * s)} ${n(.45 * s)} 0 0 1 ${n(x + .5 * s)} ${n(y + .35 * s)}V${n(y + .7 * s)}z`;
  const raio = (x, y, s, fu) => poly([[.15, -1], [-.55, .12], [-.08, .12], [-.2, 1], [.55, -.22], [.08, -.22], [.4, -1]].map(q => [x + q[0] * s, y + q[1] * s]), fu);
  const mais = (x, y, a, b, fu) => poly([[-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b]].map(q => [x + q[0], y + q[1]]), fu);
  const lua = (x, y) => `M${x} ${y}A190 190 0 0 1 ${x + 190} ${y + 290}A420 420 0 0 0 ${x} ${y}z`;
  const brasao = 'M256 20L440 90V250C440 370 350 450 256 492C162 450 72 370 72 250V90z', ziguezague = (x, y, s) => furo([x - 14 * s, y - 130 * s], [x + 30 * s, y - 40 * s], [x - 6 * s, y - 10 * s], [x + 34 * s, y + 130 * s], [x - 34 * s, y + 10 * s], [x + 2 * s, y - 24 * s]);
  Object.assign(ICON, {
    sp_samurai: lua(30, 160) + lua(150, 95) + lua(270, 30), // três luas
    sp_piromante: disco(256, 256, 128) + disco(256, 256, 88, true) + roda(8, p => { const q = [p(-46, -122), p(-58, -185), p(18, -248), p(14, -196), p(52, -176), p(46, -122)]; return `M${q[0].map(v => n(v))}Q${q[1].map(v => n(v))} ${q[2].map(v => n(v))}Q${q[3].map(v => n(v))} ${q[4].map(v => n(v))}L${q[5].map(v => n(v))}z`; }), // roda de chamas
    sp_gelida: roda(6, p => { const l = (a, b, c, d, w) => linha(...p(a, b), ...p(c, d), w); return l(0, 0, 0, -236, 34) + l(0, -120, 62, -182, 28) + l(0, -120, -62, -182, 28) + l(0, -64, 40, -104, 24) + l(0, -64, -40, -104, 24); }), // floco de neve
    sp_anao: ret(116, 24, 280, 140, 18) + ret(228, 160, 56, 176) + ret(96, 352, 320, 38, 12) + pol([92, 190], [30, 280], [74, 280], [44, 350], [128, 254], [84, 254], [122, 190]) + pol([420, 190], [482, 280], [438, 280], [468, 350], [384, 254], [428, 254], [390, 190]) + pol([150, 412], [184, 412], [130, 490], [92, 490]) + pol([239, 412], [273, 412], [273, 490], [239, 490]) + pol([362, 412], [328, 412], [382, 490], [420, 490]), // martelo e trovão
    sp_carrasco: ret(70, 24, 46, 440) + ret(396, 24, 46, 440) + ret(40, 24, 432, 44) + ret(40, 444, 432, 46) + pol([130, 112], [382, 112], [382, 300], [130, 220]) + ret(130, 340, 252, 90) + disco(256, 385, 34, true), // lâmina da sentença
    tela_pe: ret(132, 20, 248, 472, 40) + ret(164, 76, 184, 336, 8, true) + disco(256, 452, 20, true),
    tela_deitada: ret(20, 132, 472, 248, 40) + ret(76, 164, 336, 184, 8, true) + disco(452, 256, 20, true),
    vibra: ret(156, 56, 200, 400, 34) + ret(184, 104, 144, 284, 6, true) + disco(256, 422, 16, true) + linha(108, 150, 108, 362, 30) + linha(50, 196, 50, 316, 30) + linha(404, 150, 404, 362, 30) + linha(462, 196, 462, 316, 30),
    botoes: ret(24, 214, 216, 84, 14) + ret(90, 148, 84, 66, 12) + ret(90, 298, 84, 66, 12) + disco(330, 316, 60) + disco(428, 196, 60),
    // Formas dos poderes: a cor diz o elemento
    f_nova: anel(256, 256, 236, 196) + anel(256, 256, 156, 112) + disco(256, 256, 62),
    f_chuva: [[130, 200, 1], [300, 330, 1.15], [400, 140, .85]].map(([x, y, s]) => disco(x, y + 60 * s, n(56 * s)) + pol([x - 50 * s, y + 36 * s], [x + 48 * s, y + 88 * s], [x + 110 * s, y - 130 * s])).join(''),
    f_lancas: roda(8, p => pol(p(0, -246), p(36, -150), p(12, -150), p(12, -66), p(-12, -66), p(-12, -150), p(-36, -150))) + disco(256, 256, 34),
    f_ira: disco(150, 150, 84) + disco(262, 112, 100) + disco(368, 156, 78) + ret(90, 150, 340, 84, 42) + raio(256, 366, 128),
    f_vortice: curva(t => { const a = t * PI2 * 2.4, r = 20 + t * 200; return [256 + Math.cos(a) * r, 256 + Math.sin(a) * r]; }, 60, 40),
    f_almas: gota(256, 150, 130) + disco(256, 186, 40, true) + gota(120, 360, 110) + disco(120, 390, 32, true) + gota(392, 360, 110) + disco(392, 390, 32, true),
    // Conquistas
    c_gota: gota(230, 290, 230) + gota(430, 150, 90),
    c_cranios: cranio(256, 120, 92) + cranio(120, 330, 92) + cranio(392, 330, 92),
    c_foice: linha(170, 486, 345, 60, 34) + 'M330 150C230 130 130 140 36 230C80 80 210 10 362 44z',
    c_nuvem: disco(150, 180, 84) + disco(256, 130, 108) + disco(362, 180, 84) + ret(120, 190, 272, 60, 30) + ret(222, 240, 68, 190) + ret(166, 300, 180, 34, 17) + ret(110, 416, 292, 66, 33),
    c_chifres: cranio(256, 250, 150) + 'M150 170C80 160 40 100 44 20C84 84 130 100 190 104z' + 'M322 104C382 100 428 84 468 20C472 100 432 160 362 170z',
    c_monstro: disco(256, 256, 226) + furo([110, 150], [230, 215], [130, 240]) + furo([402, 150], [382, 240], [282, 215]) + furo([110, 300], [160, 330], [200, 300], [256, 335], [312, 300], [352, 330], [402, 300], [370, 400], [320, 365], [256, 420], [192, 365], [142, 400]),
    c_partida: est(256, 270, 250, 112) + ziguezague(256, 250, 1.1),
    c_tenda: pol([256, 50], [490, 450], [22, 450]) + furo([256, 210], [336, 450], [176, 450]) + linha(256, 70, 290, 20, 22) + linha(256, 70, 222, 20, 22),
    c_medalha: pol([110, 20], [220, 20], [290, 200], [200, 220]) + pol([402, 20], [292, 20], [222, 200], [312, 220]) + disco(256, 336, 152) + est(256, 336, 104, 44, 5, true),
    c_algemas: anel(126, 300, 112, 66) + anel(386, 300, 112, 66) + ret(86, 130, 80, 66, 12) + ret(346, 130, 80, 66, 12) + traco([[160, 150], [256, 100], [352, 150]], 26),
    c_infinito: curva(t => { const a = t * PI2, d = 1 + Math.sin(a) ** 2; return [256 + 210 * Math.cos(a) / d, 256 + 330 * Math.sin(a) * Math.cos(a) / d]; }, 48, 52),
    c_bigorna: pol([30, 120], [130, 130], [130, 110], [480, 110], [480, 176], [350, 226], [326, 300], [400, 360], [400, 430], [130, 430], [130, 360], [204, 300], [190, 232], [90, 206]),
    c_espadas: roda(4, p => pol(p(-18, -70), p(-18, -200), p(0, -246), p(18, -200), p(18, -70)) + linha(...p(-50, -84), ...p(50, -84), 24) + linha(...p(0, -84), ...p(0, -30), 20), Math.PI / 4),
    c_arsenal: pol([66, 330], [66, 80], [90, 34], [114, 80], [114, 330]) + ret(30, 330, 120, 30, 8) + ret(78, 360, 24, 110) + 'M176 130H336V280C336 350 300 400 256 430C212 400 176 350 176 280z' + pol([422, 30], [462, 120], [422, 170], [382, 120]) + ret(410, 150, 24, 330),
    c_intacto: brasao + furo([140, 256], [184, 212], [234, 262], [336, 160], [380, 204], [234, 350]),
    c_gema: pol([140, 80], [232, 80], [178, 190], [46, 190]) + pol([256, 90], [318, 190], [194, 190]) + pol([372, 80], [466, 190], [334, 190], [280, 80]) + pol([46, 214], [170, 214], [236, 440]) + pol([194, 214], [318, 214], [256, 466]) + pol([342, 214], [466, 214], [276, 440]),
    c_pilha: [[36, 3], [186, 7], [336, 5]].map(([x, k]) => Array.from({ length: k }, (_, i) => ret(x, 430 - i * 58, 140, 44, 22)).join('')).join(''),
    c_trio: gente(256, 250, 250) + gente(66, 330, 126) + gente(446, 330, 126),
    c_uniao: roda(8, p => disco(...p(0, -206), 36) + pol(p(-52, -106), p(-40, -152), p(40, -152), p(52, -106))) + est(256, 256, 84, 36),
    c_centelha: est(210, 290, 210, 56, 4) + est(410, 120, 104, 28, 4) + est(420, 410, 76, 20, 4),
    c_supremo: est(256, 256, 246, 140, 12) + disco(256, 256, 96, true) + raio(256, 256, 78),
    c_vassoura: linha(470, 40, 282, 228, 34) + linha(218, 196, 316, 294, 44) + pol([196, 226], [286, 316], [200, 484], [28, 312]) + furo([150, 300], [162, 312], [100, 370], [90, 360]) + furo([200, 350], [212, 362], [160, 430], [148, 418]),
    c_vulcao: pol([176, 230], [216, 262], [256, 226], [300, 264], [336, 230], [492, 480], [20, 480]) + gota(256, 110, 86) + disco(130, 150, 30) + disco(390, 130, 34) + disco(340, 40, 22) + disco(160, 50, 20),
    c_chave: anel(140, 256, 118, 62) + ret(240, 232, 250, 48, 8) + ret(430, 270, 40, 84, 6) + ret(356, 270, 40, 62, 6),
    c_cadente: est(340, 180, 160, 68) + linha(200, 240, 50, 390, 32) + linha(270, 320, 130, 460, 32) + linha(170, 130, 60, 240, 26),
    c_sacola: pol([84, 170], [428, 170], [468, 486], [44, 486]) + curva(t => [256 - 92 * Math.cos(t * Math.PI), 180 - 140 * Math.sin(t * Math.PI)], 14, 32) + disco(164, 240, 20, true) + disco(348, 240, 20, true),
    c_frasco: ret(180, 26, 152, 40, 12) + pol([206, 60], [306, 60], [306, 200], [456, 440], [424, 486], [88, 486], [56, 440], [206, 200]) + disco(200, 410, 34, true) + disco(300, 370, 24, true) + disco(320, 440, 18, true),
    c_caldeirao: disco(256, 320, 160) + ret(50, 196, 412, 52, 24) + linha(150, 420, 110, 490, 40) + linha(362, 420, 402, 490, 40) + disco(170, 120, 42) + disco(270, 70, 30) + disco(340, 140, 26),
    c_olhodragao: 'M14 256Q256 0 498 256Q256 512 14 256z' + elip(256, 256, 104, 104, 0, true) + folha(256, 160, 256, 352, 56),
    c_teia: roda(8, p => linha(256, 256, ...p(0, -240), 14)) + [80, 150, 220].map(r => traco(Array.from({ length: 9 }, (_, i) => [256 + r * Math.cos(i * PI2 / 8), 256 + r * Math.sin(i * PI2 / 8)]), 16)).join(''),
    c_lapide: 'M106 450V190A150 150 0 0 1 406 190V450z' + mais(256, 210, 92, 24, true) + ret(50, 440, 412, 46, 12),
    c_pedra: pol([130, 60], [340, 40], [470, 170], [480, 350], [370, 470], [140, 476], [30, 350], [40, 180]) + ziguezague(256, 256, 1.5),
    c_hidra: [[92, 150, -60], [256, 100, 0], [420, 150, 60]].map(([x, y, c]) => curva(t => [256 + (x - 256) * t + c * Math.sin(t * Math.PI), 470 + (y + 56 - 470) * t], 12, 46) + pol([x - 58, y + 30], [x - 40, y - 60], [x, y - 80], [x + 40, y - 60], [x + 58, y + 30], [x, y + 54]) + disco(x - 20, y - 20, 11, true) + disco(x + 20, y - 20, 11, true)).join(''),
    c_versus: traco([[46, 120], [126, 392], [206, 120]], 54) + traco([[452, 150], [400, 118], [330, 126], [300, 178], [326, 232], [396, 262], [444, 304], [430, 366], [360, 396], [290, 362]], 52),
    c_abismo: roda(12, p => pol(p(-28, -150), p(0, -248), p(28, -150))) + disco(256, 256, 166) + disco(256, 256, 116, true) + folha(256, 160, 256, 352, 80),
    c_asas: [[-90, 130, 60], [0, 200, 40], [110, 260, 0]].map(([dy, y, c]) => folha(236, y + 30, 20, y + dy, 76, c) + folha(276, y + 30, 492, y + dy, 76, -c)).join('') + disco(256, 90, 46) + folha(256, 130, 256, 490, 84),
    c_louros: [-1, 1].map(m => Array.from({ length: 7 }, (_, i) => { const a = .35 + i * .4, x = 256 + m * Math.sin(a) * 196, y = 262 + Math.cos(a) * 196; return elip(x, y, 50, 21, m * (a - .5) * -1 + (m < 0 ? Math.PI : 0)); }).join('')).join('') + est(256, 256, 116, 48),
    c_podio: ret(184, 210, 144, 276, 8) + ret(34, 300, 138, 186, 8) + ret(340, 350, 138, 136, 8) + est(256, 104, 92, 38),
    c_relampago: disco(256, 296, 194) + raio(256, 296, 140, true) + ret(206, 20, 100, 42, 10) + ret(236, 50, 40, 60) + linha(396, 160, 446, 110, 40),
    c_porumfio: cor(256, 250, 226) + ziguezague(256, 230, 1.35),
    c_garras: folha(170, 30, 60, 440, 62, -30) + folha(310, 24, 200, 480, 70, -34) + folha(440, 50, 350, 450, 62, -30),
    c_relogio: disco(256, 256, 232) + furo([234, 96], [278, 96], [278, 238], [378, 306], [354, 342], [234, 264]),
    c_divisas: [30, 170, 310].map(y => pol([50, y + 110], [256, y], [462, y + 110], [462, y + 176], [256, y + 66], [50, y + 176])).join(''),
    c_lamina: pol([190, 340], [190, 100], [226, 24], [262, 100], [262, 340]) + ret(110, 340, 232, 38, 12) + ret(206, 370, 40, 90) + disco(226, 470, 32) + est(400, 130, 100, 24, 4) + est(80, 200, 64, 16, 4),
    c_grimorio: ret(70, 26, 372, 460, 34) + ret(116, 26, 18, 380, 0, true) + est(284, 210, 116, 50, 5, true) + ret(116, 416, 290, 26, 0, true),
    c_bilhete: 'M20 130H492V206A50 50 0 0 0 492 306V382H20V306A50 50 0 0 0 20 206z' + est(256, 262, 92, 40, 5, true),
    c_pegadas: elip(150, 200, 66, 120, -.12) + elip(166, 400, 50, 56) + elip(366, 130, 66, 108, .12) + elip(350, 318, 50, 56),
    c_cinco: [[256, 96], [92, 210], [420, 210], [156, 400], [356, 400]].map(q => est(...q, 92, 38)).join(''),
    c_piramide: [1, 2, 3, 4, 5].map((k, y) => Array.from({ length: k }, (_, i) => disco(256 + (i - (k - 1) / 2) * 98, 66 + y * 95, 42)).join('')).join(''),
    c_noite: 'M300 40A222 222 0 1 0 470 340A190 190 0 0 1 300 40z' + est(410, 130, 72, 18, 4),
    c_giro: [0, Math.PI].map(g => curva(t => { const a = g + .3 + t * 2.1; return [256 + 180 * Math.cos(a), 256 + 180 * Math.sin(a)]; }, 14, 44) + pol(...[[.0, 100], [.0, 260], [.62, 176]].map(([d, r]) => [256 + r * Math.cos(g + 2.4 + d), 256 + r * Math.sin(g + 2.4 + d)]))).join(''),
    c_coracoes: cor(256, 130, 112) + cor(120, 360, 104) + cor(392, 360, 104),
    c_elmo: 'M90 486V240A166 180 0 0 1 422 240V486H300V320H212V486z' + ret(136, 226, 240, 38, 0, true) + folha(256, 70, 440, 60, 80, -50),
    c_grafico: ret(40, 380, 90, 106, 8) + ret(154, 310, 90, 176, 8) + ret(268, 230, 90, 256, 8) + ret(382, 150, 90, 336, 8) + linha(40, 270, 300, 90, 34) + pol([250, 40], [370, 40], [330, 150]),
    c_calendario: ret(40, 80, 432, 406, 36) + ret(130, 30, 44, 90, 14) + ret(338, 30, 44, 90, 14) + ret(76, 176, 360, 18, 0, true) + [0, 1, 2].map(i => ret(96 + i * 118, 226, 84, 84, 8, true) + ret(96 + i * 118, 346, 84, 84, 8, true)).join(''),
    c_labirinto: traco([[40, 480], [40, 36], [476, 36], [476, 476], [130, 476], [130, 126], [386, 126], [386, 386], [220, 386], [220, 216], [300, 216], [300, 300]], 34),
    c_antidoto: ret(190, 24, 132, 56, 12) + ret(216, 70, 80, 80) + ret(116, 140, 280, 346, 56) + mais(256, 316, 90, 30, true),
    c_arvore: disco(256, 150, 126) + disco(146, 260, 104) + disco(366, 260, 104) + ret(150, 220, 212, 120, 40) + pol([222, 330], [290, 330], [320, 490], [192, 490]),
    // Botões, missões, loja e atributos
    sp_maga: anel(256, 256, 236, 184) + ret(174, 150, 58, 212, 12) + ret(280, 150, 58, 212, 12),
    mochila: ret(96, 120, 320, 366, 70) + curva(t => [256 - 62 * Math.cos(t * Math.PI), 130 - 84 * Math.sin(t * Math.PI)], 12, 30) + ret(28, 260, 48, 180, 20) + ret(436, 260, 48, 180, 20) + ret(140, 290, 232, 24, 0, true) + ret(232, 330, 48, 60, 8, true),
    elos: anel(176, 256, 156, 104) + anel(336, 256, 156, 104),
    saco: pol([150, 30], [206, 56], [256, 26], [306, 56], [362, 30], [318, 130], [194, 130]) + ret(170, 146, 172, 30, 15) + 'M196 192H316C420 250 480 340 470 420C464 470 430 488 380 488H132C82 488 48 470 42 420C32 340 92 250 196 192z' + disco(256, 346, 84, true) + disco(256, 346, 54),
    lampada: disco(256, 196, 166) + ret(190, 320, 132, 70, 10) + ret(196, 404, 120, 32, 14) + ret(216, 450, 80, 34, 16),
    cheia: [[40, 40, 1, 1], [472, 40, -1, 1], [40, 472, 1, -1], [472, 472, -1, -1]].map(([x, y, a, b]) => pol([x, y], [x + 160 * a, y], [x + 160 * a, y + 56 * b], [x + 56 * a, y + 56 * b], [x + 56 * a, y + 160 * b], [x, y + 160 * b])).join(''),
    bomba: disco(220, 310, 176) + pol([300, 120], [390, 210], [350, 250], [260, 160]) + curva(t => [350 + 80 * t, 160 - 70 * Math.sin(t * 2.2)], 10, 24) + est(440, 90, 70, 26, 6) + elip(160, 250, 48, 24, -.8, true),
    altar: ret(80, 424, 352, 62, 10) + ret(176, 260, 160, 170) + ret(116, 214, 280, 50, 10) + gota(256, 112, 104),
    mira: anel(256, 256, 186, 136) + [[256, 10, 256, 130], [256, 382, 256, 502], [10, 256, 130, 256], [382, 256, 502, 256]].map(q => linha(...q, 40)).join('') + disco(256, 256, 36),
    pocao: disco(256, 330, 158) + ret(206, 90, 100, 130) + ret(180, 34, 152, 60, 16) + cor(256, 336, 84, true),
    pilha_raio: ret(110, 76, 292, 410, 40) + ret(196, 24, 120, 60, 12) + raio(256, 286, 140, true),
    presente: ret(60, 240, 392, 246, 16) + ret(34, 150, 444, 78, 12) + folha(256, 150, 120, 50, 76, 20) + folha(256, 150, 392, 50, 76, -20) + ret(238, 252, 36, 234, 0, true),
    veloz: [40, 180, 320].map(x => pol([x, 80], [x + 66, 80], [x + 166, 256], [x + 66, 432], [x, 432], [x + 100, 256])).join(''),
  });
}
