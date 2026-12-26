'use strict';
/* O que derrotou o herói: hurt() guarda em G.by quem bateu e com qual golpe, e a tela final mostra com uma dica. */
const FOE_NAME = { goblin: 'Goblin', bat: 'Morcego', skeleton: 'Esqueleto', spider: 'Aranha', orc: 'Orc', mage: 'Mago', frostSpider: 'Aranha de Gelo', golem: 'Golem', demon: 'Demônio', escudeiro: 'Escudeiro', bomba: 'Goblin-Bomba', xama: 'Xamã', fera: 'Fera' };
const BLOW = {
  corpo: ['contato', 'Não deixe a horda fechar o cerco: use a esquiva para atravessar.'],
  corpoChefe: ['contato', 'Mantenha distância: encostar no chefe tira muita vida.'],
  tiro: ['bola de magia', 'Ande para o lado do tiro, não para trás. A esquiva atravessa as bolas de magia.'],
  investida: ['investida', 'Quando a faixa vermelha aparecer, saia para o lado, não para trás.'],
  sopro: ['sopro de fogo', 'O sopro sai em leque: dê a volta no dragão assim que o chão ficar vermelho.'],
  erupcao: ['erupção', 'O fogo avança em três linhas: fique no espaço entre elas.'],
  salto: ['salto', 'Saia do círculo vermelho antes de a rainha cair e fuja das teias, que deixam você lento.'],
  covas: ['chamas das covas', 'Saia dos círculos vermelhos: um deles sempre nasce embaixo de você.'],
  cruz: ['raios em cruz', 'Fique no espaço entre as linhas vermelhas.'],
  sumir: ['explosão das almas', 'Quando o lich sumir, ele volta perto de você: afaste-se do círculo.'],
  meteoros: ['meteoros', 'Continue andando: os círculos vermelhos mostram onde eles vão cair.'],
  raios: ['raios cruzados', 'Fique no espaço entre as linhas vermelhas.'],
  corte: ['corte de espada', 'Ele corta em sequência: passe para as costas dele entre um leque e outro.'],
  giro: ['giro da espada', 'Primeiro saia de perto; logo depois volte para o centro, onde o anel não pega.'],
  ondas: ['ondas do vazio', 'As ondas abrem em leque: fique entre duas linhas e troque de espaço na segunda.'],
  sombra: ['golpe pelas costas', 'Quando ele sumir, continue andando: ele aparece atrás de você.'],
  laminas: ['chuva de lâminas', 'Não pare nem volte: os círculos seguem os seus passos.'],
  cacada: ['caçada do Olho', 'Não pare nem volte: os círculos seguem os seus passos.'],
  raio: ['raio do Olho', 'Corra no mesmo sentido em que o raio gira. Perto do Olho é mais fácil.'],
  grade: ['grade do Abismo', 'Fique no meio de um quadrado, longe das linhas.'],
  piscar: ['explosão do Abismo', 'Corra para perto dele: o único lugar seguro é junto do Olho.'],
  lancas: ['lanças de luz', 'Ande sempre: cada lança cai onde você está.'],
  roda: ['roda de luz', 'Gire junto com os raios, perto do Serafim.'],
  julgamento: ['Julgamento', 'Corra para um dos círculos verdes: só eles são seguros.'],
  abalo: ['abalo do chão', 'Saia de perto e, quando o centro explodir, volte para dentro.'],
  pedras: ['chuva de pedras', 'Continue andando entre os círculos vermelhos.'],
  rachadura: ['rachaduras', 'Fique no espaço entre as linhas, de preferência longe dele.'],
  bote: ['bote das três cabeças', 'As cabeças atacam uma de cada vez: vá para o lado que já atacou.'],
  veneno: ['poça de veneno', 'O veneno fica no chão por alguns segundos: dê a volta.'],
  pavio: ['explosão', 'Quando o goblin do barril parar, saia do círculo vermelho. Se ele morrer antes, não explode.'],
  saltoFera: ['salto', 'A fera cai onde o círculo aparecer: ande para o lado e não volte.'],
  arena: ['fogo da arena', 'A arena encolhe a cada fase: lute mais perto do centro.'],
};
const cityFoe = type => G.theme?.city && CITY_SKIN[type] ? 'Zumbi' : FOE_NAME[type] || 'Inimigo';
/** Nome para mostrar: o chefe sem estrelas nem fase; os fortes ganham "de elite". */
const foeName = e => e.boss ? e.boss.name : cityFoe(e.type) + (e.elite ? ' de elite' : '');
/** who pode ser um inimigo ou um texto pronto, como o do evento. */
function noteBlow(who, how) { G.by = { who: typeof who === 'string' ? who : who ? foeName(who) : '', how, foe: typeof who !== 'string' }; }
const touchBlow = e => !e.boss ? 'corpo' : e.charge > 0 ? 'investida' : 'corpoChefe';
function defeatHtml() {
  const b = G.by, m = b && BLOW[b.how]; if (P.hp > 0 || !m || !b.who) return ''; // quem desistiu não foi derrotado
  return `<div class="by">${ico('caveira', '#ff8a8a')} Derrotado por: <b>${b.who}</b> ${b.foe ? ' (' + m[0] + ')' : ''}<small>Dica: ${m[1]}</small></div>`;
}
