/*
 * perfis.js - o que cada robo tem: parametros (nomes e faixas da TABELA do
 * console.cpp de cada firmware), comandos, testes, barra e textos.
 *
 * Os tres firmwares vem do EVA-RT 1.2.2 (c) 2025 EXOTIC TEAM MX e falam o
 * mesmo console de texto, com diferencas pequenas que estao aqui:
 *   saturn     therickmatos/Seguidor-de-linha    firmware/seguidor
 *   dreamcast  therickmatos/Perseguidor-de-linha firmware/perseguidor
 *   qx         therickmatos/Perseguidor-qx       firmware/principal
 * Se a TABELA de um firmware mudar, mude aqui junto (os testes do app
 * conferem os nomes contra as respostas gravadas em testes/fixtures).
 *
 * Licenca AGPL-3.0, como os firmwares.
 */
'use strict';

var PERFIS = (function () {
  // [nome, minimo, maximo, passo do + e -, descricao]
  const PD = (mm) => ({
    titulo: 'Controle (PD)', aberto: true, params: [
      ['kp', 0, 2, 0.005, `Ganho proporcional: PWM por unidade de erro (1000 = ${mm} mm)`],
      ['kd', 0, 20, 0.05, 'Ganho derivativo: PWM por unidade de erro por ms'],
      ['fd', 1, 100, 5, 'Filtro da derivada: % da leitura nova por ciclo (100 = sem filtro)'],
    ],
  });
  const VELOCIDADE = {
    titulo: 'Velocidade', aberto: true, params: [
      ['vel', 0, 255, 5, 'PWM base nas curvas, no nível 0 (SPEED do EVA-RT)'],
      ['reta', 0, 200, 5, 'PWM a mais nas retas (0 = velocidade única)'],
      ['passo', 0, 50, 1, 'Aumento de vel por nível (botão 2)'],
      ['nivel', 0, 40, 1, 'Nível ao ligar'],
      ['acel', 10, 20000, 50, 'PWM por segundo ao acelerar (também é a rampa da largada)'],
      ['re', 0, 255, 5, 'Ré máxima da roda de dentro (PWM)'],
    ],
  };
  const CURVAS = {
    titulo: 'Curvas e retas', aberto: false, params: [
      ['ecurva', 50, 5500, 50, '|erro| acima disso é entrada de curva: volta para vel na hora'],
      ['treta', 0, 5000, 10, 'ms com |erro| abaixo de ecurva/2 para poder passar de vel'],
      ['rreta', 0, 200, 1, 'Curvatura (% do PWM) até a qual anda em vel + reta'],
      ['rcurva', 0, 200, 1, 'Curvatura a partir da qual anda em vel (entre as duas, proporcional)'],
      ['fcurva', 0, 200, 5, 'Freada ao baixar a velocidade: % da queda aplicada a mais'],
      ['tfcurva', 1, 500, 5, 'Duração da freada (constante de tempo, ms; fcurva 0 = sem freada)'],
    ],
  };
  const VENTOINHA = {
    titulo: 'Ventoinha', aberto: true, params: [
      ['vent', 0, 255, 5, 'PWM da ventoinha no nível 0'],
      ['vpasso', 0, 50, 1, 'Aumento da ventoinha por nível'],
    ],
  };
  const EDF = {
    titulo: 'EDF', aberto: true, params: [
      ['vent', 0, 255, 5, 'EDF no nível 0 (0..255 = 1000..2000 µs no ESC)'],
      ['vpasso', 0, 50, 1, 'Aumento da EDF por nível'],
    ],
  };
  const MARCAS = {
    titulo: 'Marcas e chegada', aberto: false, params: [
      ['cruz', 0, 2000, 10, 'ms: depois de um cruzamento na barra, ignora a próxima marca de cada lado'],
      ['nmarcas', 1, 10, 1, 'Marcas da direita até parar (2 = partida + chegada)'],
      ['tminvolta', 0, 60000, 100, 'ms mínimos entre a partida e a chegada'],
    ],
  };
  const parada = (seguidor) => ({
    titulo: 'Parada e segurança', aberto: false, params: [
      ['perdido', 1, 2000, 10, 'ms sem ver a linha até desligar'],
      ['tmax', 0, 600, 10, seguidor ? 's: desliga se a volta passar disso (0 = sem limite)'
        : 's até desligar sozinho (0 = sem limite; a partida tem 2 min e o juiz pode estender)'],
      ['freio', 0, 300, 5, seguidor ? 'Ré para frear na chegada: % do PWM base do momento'
        : 'Ré no comando de parada: % do PWM base do momento'],
      ['tfreio', 0, 1000, 5, seguidor ? 'ms de ré (voltou para trás: diminua; passou: aumente)'
        : 'ms de ré (voltou para trás: diminua; demorou a parar: aumente)'],
    ],
  });
  const NEC = {
    titulo: 'Controle IR (NEC)', aberto: false, params: [
      ['nec', 0, 1, 1, '1 = aceita o controle NEC do kit (outro igual por perto também larga e para o robô)'],
      ['necend', 0, 65535, 1, 'Endereço do controle (o teste "Controle IR" mostra)'],
      ['necpart', 0, 255, 1, 'Tecla de partida'],
      ['necpara', 0, 255, 1, 'Tecla de parada'],
    ],
  };
  const BATERIA = {
    titulo: 'Bateria', aberto: false, params: [
      ['comp', 0, 1, 1, '1 = compensa o PWM pela tensão da bateria'],
      ['vref', 6000, 9000, 50, 'mV em que os PWM acima valem como estão'],
      ['batcal', 300, 900, 1, 'Ajuste do divisor (décimos de mV por contagem). Use "Calibrar a leitura" abaixo'],
      ['batmin', 0, 9000, 50, 'mV: abaixo disso avisa antes de largar'],
    ],
  };
  const OUTROS_QX = {
    titulo: 'Avisos', aberto: false, params: [
      ['bipe', 0, 120, 5, 'Volume do bipe nos motores (0 = mudo)'],
    ],
  };

  // Testes: cmd e o comando; fluxo = so para com uma tecla; perigo = gira
  // roda ou liga ventoinha (pede a trava de seguranca); fim = ultima linha;
  // depoisMs = quanto o robo ainda fica ocupado depois dela.
  const T = {
    motores: (pwm, depoisMs, fim) => ({
      id: 'motores', cmd: 'motores', rotulo: 'Rodas', perigo: true, fim: /roda DIREITA para tras/, depoisMs,
      sub: `esq. frente/ré, dir. frente/ré: PWM ${pwm}, 0,5 s cada`, max: 15000, ...(fim || {}),
    }),
    edf: {
      id: 'edf', cmd: 'edf', rotulo: 'EDF', perigo: true, edf: true, fim: /EDF desligada/, max: 25000,
      sub: '15 s no nível atual (SW2 ligada). PARAR desliga',
    },
    mux: {
      id: 'm', cmd: 'm', rotulo: 'Canais do mux', fim: /^(OK|NAO CONFERE)/, max: 14000,
      sub: '8 s: passe a mão sobre toda a barra',
    },
    ir: { id: 'ir', cmd: 'ir', rotulo: 'Controle IR', fluxo: true, sub: 'mostra os quadros RC5 e NEC recebidos' },
    cru: (sub) => ({ id: 'r', cmd: 'r', rotulo: 'Leitura crua', fluxo: true, sub }),
    cor: { id: 'cor', cmd: 'cor', rotulo: 'Trocar a cor da linha', fim: /^linha /, max: 3000, sub: 'só até desligar' },
  };

  const saturn = {
    id: 'saturn',
    nome: 'RUSH - SATURN',
    curto: 'Saturn',
    tipo: 'Seguidor de linha',
    descricao: 'ATmega328P · barra V1 com 12 sensores · marcas A5/A6 · HC-05',
    repositorio: 'therickmatos/Seguidor-de-linha',
    pasta: 'firmware/seguidor',
    fw: 'seguidor',
    foto: 'img/saturn.svg',
    cor: '#f0a830',
    conexoes: ['serial', 'simulado'],
    reiniciaNaUsb: true,
    barra: 'v1',
    nSensores: 12,
    erroMax: 5500,
    mmPorMil: 7.8,
    palavra: { partida: 'tentativa', ventoinha: 'ventoinha' },
    grupos: [PD('7,8'), VELOCIDADE, CURVAS, VENTOINHA, MARCAS, parada(true), BATERIA],
    recursos: { bateria: true, marcas: true, arena: false, nec: false, mapa: false, cor: false, edf: false, ble: false, leitura: false },
    fimResumo: /^bateria /,
    semPartida: /nenhuma tentativa/,
    log: ['ms', 'erro', 'esq', 'dir', 'vista', 'cruz', 'marcaE', 'marcaD', 'reta'],
    // ordem e valores de fabrica da TABELA e do parametrosPadrao() (o simulado usa)
    tabela: 'kp kd fd vel reta passo vent vpasso nivel ecurva treta rreta rcurva acel fcurva tfcurva re perdido cruz nmarcas tminvolta tmax freio tfreio comp vref batcal batmin',
    padrao: { kp: 0.06, kd: 0.4, fd: 50, vel: 40, reta: 10, passo: 5, vent: 180, vpasso: 14, nivel: 0, ecurva: 600, treta: 60, rreta: 15, rcurva: 40, acel: 300, fcurva: 100, tfcurva: 40, re: 255, perdido: 100, cruz: 300, nmarcas: 2, tminvolta: 2000, tmax: 120, freio: 100, tfreio: 75, comp: 1, vref: 7600, batcal: 588, batmin: 7000 },
    float32: true,              // ATmega: double = float (afeta o arredondamento do print)
    cru: { cabecalho: /^C0\.\.C15 \| A5/, extras: ['marca E (A5)', 'marca D (A6)'], depois: ['bateria mV'] },
    testes: [T.motores(30, 1600), T.cru('16 canais do mux, marcas A5/A6 e bateria')],
    avisos: [
      'Pela USB (CH340), abrir a porta reinicia o robô: o app espera ele voltar.',
      'O firmware lê as marcas só em A5 e A6; os QRE internos (D8/D9) ainda não são lidos.',
    ],
  };

  const dreamcast = {
    id: 'dreamcast',
    nome: 'RUSH - Dreamcast',
    curto: 'Dreamcast',
    tipo: 'Perseguidor',
    descricao: 'ATmega328P · barra V1 com 12 sensores · módulo de início IR · HC-05',
    repositorio: 'therickmatos/Perseguidor-de-linha',
    pasta: 'firmware/perseguidor',
    fw: 'perseguidor',
    foto: 'img/dreamcast.svg',
    cor: '#3d8ff0',
    conexoes: ['serial', 'simulado'],
    reiniciaNaUsb: true,
    barra: 'v1',
    nSensores: 12,
    erroMax: 5500,
    mmPorMil: 7.8,
    palavra: { partida: 'partida', ventoinha: 'ventoinha' },
    grupos: [PD('7,8'), VELOCIDADE, CURVAS, VENTOINHA, parada(false), NEC, BATERIA],
    recursos: { bateria: true, marcas: false, arena: true, nec: true, mapa: false, cor: false, edf: false, ble: false, leitura: false },
    fimResumo: /^bateria /,
    semPartida: /nenhuma partida/,
    log: ['ms', 'erro', 'esq', 'dir', 'vista', 'faixa', 'reta'],
    tabela: 'kp kd fd vel reta passo vent vpasso nivel ecurva treta rreta rcurva acel fcurva tfcurva re perdido tmax freio tfreio nec necend necpart necpara comp vref batcal batmin',
    padrao: { kp: 0.06, kd: 0.4, fd: 50, vel: 40, reta: 10, passo: 5, vent: 180, vpasso: 14, nivel: 0, ecurva: 600, treta: 60, rreta: 15, rcurva: 40, acel: 300, fcurva: 100, tfcurva: 40, re: 255, perdido: 100, tmax: 180, freio: 100, tfreio: 75, nec: 1, necend: 0, necpart: 69, necpara: 70, comp: 1, vref: 7600, batcal: 588, batmin: 7000 },
    float32: true,
    cru: { cabecalho: /^C0\.\.C15 \| IR/, extras: ['IR (1 = sem portadora)'], depois: ['bateria mV'] },
    testes: [T.motores(30, 1600), T.ir, T.cru('16 canais do mux, pino do IR e bateria')],
    avisos: [
      'Pela USB (CH340), abrir a porta reinicia o robô: o app espera ele voltar.',
    ],
  };

  const qx = {
    id: 'qx',
    nome: 'Perseguidor-qx',
    curto: 'Perseguidor-qx',
    tipo: 'Perseguidor',
    descricao: 'ESP32-C3 · QRE-8D com 8 sensores · EDF · Bluetooth LE e USB',
    repositorio: 'therickmatos/Perseguidor-qx',
    pasta: 'firmware/principal',
    fw: 'Perseguidor-qx',
    foto: 'img/qx.svg',
    cor: '#a98bff',
    conexoes: ['serial', 'ble', 'simulado'],
    reiniciaNaUsb: false,
    barra: 'qre8d',
    nSensores: 8,
    erroMax: 3500,
    mmPorMil: 9.525,
    palavra: { partida: 'partida', ventoinha: 'EDF' },
    grupos: [PD('9,525'), VELOCIDADE, CURVAS, EDF, parada(false), NEC, OUTROS_QX],
    recursos: { bateria: false, marcas: false, arena: true, nec: true, mapa: true, cor: true, edf: true, ble: true, leitura: true },
    fimResumo: /^ciclo max /,
    semPartida: /nenhuma partida/,
    log: ['ms', 'erro', 'esq', 'dir', 'vista', 'faixa', 'reta'],
    tabela: 'kp kd fd vel reta passo vent vpasso nivel ecurva treta rreta rcurva acel fcurva tfcurva re perdido tmax freio tfreio nec necend necpart necpara bipe',
    padrao: { kp: 0.0733, kd: 0.4885, fd: 50, vel: 60, reta: 0, passo: 10, vent: 100, vpasso: 0, nivel: 0, ecurva: 491, treta: 60, rreta: 15, rcurva: 40, acel: 300, fcurva: 100, tfcurva: 40, re: 255, perdido: 100, tmax: 180, freio: 100, tfreio: 75, nec: 1, necend: 0, necpart: 69, necpara: 70, bipe: 40 },
    float32: false,             // ESP32: double de 64 bits
    cru: { cabecalho: /^C0\.\.C15 \(12 bits\)/, extras: ['IR (1 = sem portadora)'], depois: [] },
    testes: [T.motores(120, 2100), T.edf, T.mux, T.ir, T.cru('16 canais do mux (12 bits) e pino do IR'), T.cor],
    ble: { nome: 'Perseguidor', senhaPadrao: '1234' },
    avisos: [
      'Com LARGADA_AUTO ligada (config.h de hoje), em "pronto" o robô sai sozinho se a barra vir a linha por 3 s.',
      'Com SEM_CALIBRACAO ligada, o "?" diz "ok" mas a barra ao vivo responde "calibre antes".',
    ],
  };

  const todos = { saturn, dreamcast, qx };
  for (const p of Object.values(todos)) {
    p.tabela = p.tabela.split(' ');
    p.def = {};
    p.ordem = [];
    for (const g of p.grupos) {
      for (const [nome, min, max, passo, txt] of g.params) {
        p.def[nome] = { nome, min, max, passo, txt, decimais: Number.isInteger(passo) ? 0 : 3 };
        p.ordem.push(nome);
      }
    }
  }
  return todos;
})();

if (typeof module !== 'undefined') module.exports = PERFIS;
