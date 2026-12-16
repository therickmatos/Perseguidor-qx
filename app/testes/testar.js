/*
 * testar.js - testes automaticos dos leitores, dos perfis e da conexao.
 *
 * As conferencias dos leitores, antes feitas a mao contra as fixtures,
 * viram assercoes aqui. No fim roda conferir_simulado.js (o robo simulado
 * contra o firmware compilado no PC).
 *
 * Uso: node app/testes/testar.js
 * Sem dependencias. Sai com 1 se algo falhar.
 *
 * Licenca AGPL-3.0.
 */
'use strict';

const path = require('path');
const { spawnSync } = require('child_process');

const raiz = path.join(__dirname, '..');
const Leitores = require(path.join(raiz, 'js/leitores.js'));
const PERFIS = require(path.join(raiz, 'js/perfis.js'));
const Conexao = require(path.join(raiz, 'js/conexao.js'));

let falhas = 0;
let okN = 0;

function ok(msg) { okN++; console.log('ok  ' + msg); }
function falha(msg) {
  falhas++;
  console.log('FALHA  ' + msg);
}
function igual(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function mesmoConjunto(a, b) {
  const sa = [...a].sort();
  const sb = [...b].sort();
  return igual(sa, sb);
}
function assert(cond, msg) {
  if (cond) ok(msg);
  else falha(msg);
}

function fixture(id) {
  return require(path.join(__dirname, 'fixtures', id + '.json'));
}
function cena(fix, nome) {
  const c = fix.cenas.find((x) => x.nome === nome);
  if (!c) throw new Error('cena ausente: ' + nome);
  return c;
}
function ls(c) { return Leitores.linhas(c.recebido); }
function nomesP(texto) {
  const nomes = [];
  const re = /([a-z]+)=/g;
  let m;
  while ((m = re.exec(texto))) nomes.push(m[1]);
  return nomes;
}

function conferirLeitores(id, nParams) {
  const fix = fixture(id);
  const perfil = PERFIS[id];
  const ajuda = cena(fix, 'ajuda');
  const e = Leitores.estado(ls(ajuda));
  assert(e.fw === perfil.fw, id + ' ?: firmware ' + perfil.fw);
  assert(e.comandos && e.comandos.length > 0, id + ' ?: termina em comandos');
  assert(e.nivel && e.nivel.n === 0, id + ' ?: nivel 0');

  const lista = cena(fix, 'lista');
  const nomes = nomesP(lista.recebido);
  assert(nomes.length === nParams, id + ' p: ' + nomes.length + ' de ' + nParams + ' parametros');
  assert(igual(nomes, perfil.tabela), id + ' p: nomes na ordem da TABELA');
  const doGrupo = [];
  for (const g of perfil.grupos) for (const p of g.params) doGrupo.push(p[0]);
  assert(mesmoConjunto(doGrupo, perfil.tabela), id + ' grupos cobrem a TABELA');
  assert(mesmoConjunto(perfil.ordem, perfil.tabela), id + ' ordem cobre a TABELA');
  const pares = Leitores.pares(ls(lista));
  for (const nome of perfil.tabela) {
    const d = perfil.def[nome];
    const v = perfil.padrao[nome];
    if (!(d.min <= v && v <= d.max)) falha(id + ' padrao fora da faixa: ' + nome);
  }
  assert(Object.keys(pares).length === nParams, id + ' pares leu ' + nParams + ' nomes');

  const vazio = fix.cenas.find((c) => /resumo sem/.test(c.nome));
  const rv = Leitores.resumo(ls(vazio));
  assert(rv.nenhuma === true && perfil.semPartida.test(vazio.recebido), id + ' res sem partida');

  const regVazio = Leitores.registro(ls(cena(fix, 'registro vazio')));
  assert(regVazio && igual(regVazio.colunas, perfil.log) && regVazio.dados.length === 0, id + ' log vazio');

  const reg = Leitores.registro(ls(cena(fix, 'registro')));
  assert(reg && reg.dados.length === 120 && reg.completo, id + ' log: 120 linhas, ultima com ms 0');
  assert(reg.dados[reg.dados.length - 1][0] === 0, id + ' log: ultima linha comeca com 0,');
  assert(igual(reg.colunas, perfil.log), id + ' log: colunas do perfil');

  const cal = Leitores.calibracao(ls(cena(fix, 'tabela da calibracao (sozinho)')));
  assert(cal.length >= perfil.nSensores, id + ' calibracao: ' + cal.length + ' linhas');
  if (id !== 'qx') {
    const s3 = cal.find((x) => x.nome === 'S3');
    assert(s3 && s3.semContraste, id + ' calibracao: S3 sem contraste');
  } else {
    assert(cal[0].canal === 0 && cal[0].delta === 3300, 'qx calibracao: canal e delta');
  }

  const cruCena = cena(fix, 'leitura crua');
  const cruLs = ls(cruCena).filter((l) => Leitores.cru(l));
  const cru = Leitores.cru(cruLs[0]);
  assert(cru && cru.canais.length === 16, id + ' r: 16 canais');
  assert(perfil.cru.cabecalho.test(ls(cruCena)[0]), id + ' r: cabecalho');
}

function conferirSensores() {
  const sat = fixture('saturn');
  const s = Leitores.sensores(ls(cena(sat, 'sensores'))[0]);
  assert(s && s.valores.length === 12 && s.erro === -732 && s.vista && !s.cruz && s.marcas && !s.marcaD, 'saturn s: 12 valores, L---');
  const ponta = Leitores.sensores(ls(cena(sat, 'sensores na ponta e marca direita'))[0]);
  assert(ponta && ponta.erro === 5500 && ponta.marcaD && !ponta.marcaE, 'saturn s: marca D');
  const faixaS = Leitores.sensores(ls(cena(sat, 'sensores na faixa'))[0]);
  assert(faixaS && faixaS.cruz && faixaS.valores.every((v) => v === 255), 'saturn s: faixa LX');

  const dre = fixture('dreamcast');
  const sd = Leitores.sensores(ls(cena(dre, 'sensores'))[0]);
  assert(sd && sd.valores.length === 12 && sd.erro === -732 && sd.vista && !sd.marcas, 'dreamcast s: L X sem marcas');
  const fd = Leitores.sensores(ls(cena(dre, 'sensores na faixa'))[0]);
  assert(fd && fd.cruz && !fd.marcas, 'dreamcast s: faixa');

  const qx = fixture('qx');
  const sq = Leitores.sensores(ls(cena(qx, 'sensores'))[0]);
  assert(sq && sq.valores.length === 8 && sq.erro === -707 && sq.vista && !sq.cruz, 'qx s: 8 valores');
  const sem = Leitores.sensores(ls(cena(qx, 'sensores sem linha'))[0]);
  assert(sem && sem.erro === 0 && !sem.vista && !sem.cruz, 'qx s: sem linha');
  const dir = Leitores.sensores(ls(cena(qx, 'sensores a direita'))[0]);
  assert(dir && dir.erro === 3000 && dir.vista, 'qx s: a direita');
  assert(Leitores.sensores('calibre antes') === null, 's: calibre antes nao e leitura');
}

function conferirResumos() {
  const sat = Leitores.resumo(ls(cena(fixture('saturn'), 'resumo')));
  assert(sat.motivo === 'CHEGADA' && sat.voltaS === 2.5 && sat.totalS === 3.044, 'saturn res: chegada');
  assert(sat.marcasE === 2 && sat.marcasD === 2 && sat.cruzamentos === 1 && sat.erroMax === 1303, 'saturn res: marcas');
  assert(sat.bateria && sat.bateria.mv === 7849 && !sat.bateria.baixa, 'saturn res: bateria');
  const baixa = Leitores.estado(ls(cena(fixture('saturn'), 'ajuda bateria baixa')));
  assert(baixa.bateria && baixa.bateria.baixa && baixa.bateria.mv === 6615, 'saturn ?: bateria baixa');
  const perdeu = Leitores.resumo(ls(cena(fixture('saturn'), 'resumo perdeu')));
  assert(perdeu.texto === 'perdeu a linha', 'saturn res: motivo perdeu');

  const dre = Leitores.resumo(ls(cena(fixture('dreamcast'), 'resumo')));
  assert(dre.motivo === 'COMANDO DE PARADA' && dre.totalS === 3.6 && dre.linhasPartida === 2 && dre.voltas === 1, 'dreamcast res: andou');
  assert(dre.vent === 208 && dre.emRetaPct === 11, 'dreamcast res: ventoinha');

  const qx = Leitores.resumo(ls(cena(fixture('qx'), 'resumo')));
  assert(qx.motivo === 'COMANDO DE PARADA' && qx.vent === 100 && qx.cicloMaxUs === 200 && qx.periodoUs === 2000 && qx.atrasados === 0, 'qx res: ciclo');
  assert(!qx.bateria, 'qx res: sem linha de bateria');
}

function conferirMapaEIr() {
  const qx = fixture('qx');
  const ruim = Leitores.mapa(ls(cena(qx, 'conferir canais com C5 parado')));
  assert(ruim.confere === false && ruim.ativos.indexOf(5) < 0 && ruim.mapa.indexOf(5) >= 0, 'qx m: C5 faltando, confere falso');
  const bom = Leitores.mapa(ls(cena(qx, 'conferir canais')));
  assert(bom.confere === true && bom.ativos.length === 8, 'qx m: ok');

  const ir = ls(cena(qx, 'controle IR')).map(Leitores.quadroIR).filter(Boolean);
  assert(ir.length === 5, 'qx ir: 5 quadros');
  assert(ir[0].protocolo === 'RC5' && ir[0].significado === 'partida' && ir[0].end === 7 && ir[0].cmd === 13, 'qx ir: partida RC5');
  assert(ir[2].protocolo === 'NEC' && ir[2].significado === 'partida', 'qx ir: partida NEC');
  assert(ir[3].significado === 'programar', 'qx ir: programar');
  assert(ir[4].significado === 'outro', 'qx ir: outro aparelho');
  const off = ls(cena(qx, 'controle IR com NEC desligado')).map(Leitores.quadroIR).filter(Boolean);
  assert(off.length === 1 && /nec=1/.test(off[0].nota), 'qx ir: NEC desligado');

  const arena = Leitores.arena(ls(cena(fixture('dreamcast'), 'ajuda com arena')).find((l) => l.startsWith('modulo')));
  assert(arena && arena.n === 12 && !arena.padrao && arena.partida.cmd === 13 && arena.parada.cmd === 12, 'dreamcast arena 12');
  const nunca = Leitores.estado(ls(cena(fixture('dreamcast'), 'ajuda')));
  assert(nunca.arena && nunca.arena.padrao && nunca.nec && nunca.nec.partida === 69, 'dreamcast ?: arena padrao e NEC');
}

function conferirEstadoQx() {
  const qx = fixture('qx');
  const lenta = Leitores.estado(ls(cena(qx, 'ajuda com leitura lenta')));
  assert(lenta.leitura && lenta.leitura.lenta && lenta.leitura.us === 1620 && lenta.leitura.ciclo === 2000, 'qx ?: leitura lenta');
  const normal = Leitores.estado(ls(cena(qx, 'ajuda')));
  assert(normal.leitura && !normal.leitura.lenta && normal.calibracao === 'ok' && normal.linha === 'branca', 'qx ?: leitura ok e linha branca');
  assert(normal.bluetooth && normal.bluetooth.nome === 'Perseguidor-qx' && /esperando/.test(normal.bluetooth.estado), 'qx ?: bluetooth esperando');
  assert(normal.nivel.us === 1392 && normal.nivel.vent === 100, 'qx ?: EDF em us');
  const sem = Leitores.estado(ls(cena(qx, 'ajuda sem calibracao')));
  assert(sem.calibracao === 'falta', 'qx ?: sem calibracao');
  const grav = Leitores.estado(ls(cena(qx, 'ajuda com calibracao gravada')));
  assert(grav.calibracao === 'gravada', 'qx ?: calibracao gravada');
  const cel = Leitores.estado(ls(cena(qx, 'ajuda com celular liberado')));
  assert(cel.bluetooth && cel.bluetooth.estado === 'conectado', 'qx ?: celular liberado');
}

function conferirEspontaneas() {
  const casos = [
    ['fim: CHEGADA | volta 1 s | total 1 s', 'fim'],
    ['nivel 2: curva 50 reta 60 ventoinha 208', 'nivel'],
    ['canal\tmin\tmax', 'calibracao'],
    ['sensor\tcanal\tmin\tmax\tdelta', 'calibracao'],
    ['calibracao aceita e gravada', 'calibrado'],
    ['BATERIA BAIXA: 6600 mV', 'bateriaBaixa'],
    ['largada automatica: linha vista por 3000 ms = sai', 'largadaAuto'],
    ['largada automatica armada', 'largadaArmada'],
    ['pronto: botao 1 = largar', 'pronto'],
    ['botao 1 = calibrar | botao 2 = usar a calibracao gravada', 'espera'],
    ['partida ignorada: calibre antes', 'partidaIgnorada'],
    ['seguidor 0.1.0 - baseado no EVA-RT (c) EXOTIC TEAM MX, AGPL-3.0', 'banner'],
    ['IR RC5 endereco 7 comando 1 (nao e para este robo)', 'irOutro'],
  ];
  for (const [linha, tipo] of casos) {
    const ev = Leitores.espontanea(linha);
    assert(ev && ev.tipo === tipo, 'espontanea ' + tipo);
  }
  const larg = Leitores.espontanea('largada automatica: linha vista por 3000 ms = sai');
  assert(larg.ms === 3000, 'espontanea largada: 3000 ms');
  assert(Leitores.espontanea('kp=0.060') === null, 'espontanea ignora parametro');
  const cru = Leitores.cru('3\t4\t5\t6\t206\t205\t204\t203\t202\t201\t200\t199\t198\t197\t196\t195\t| 214\t33\t| 7849');
  assert(cru && cru.extras.length === 2 && cru.depois[0] === 7849, 'r: marcas e bateria');
}

function relogio() {
  let t = 0;
  return {
    t: () => t,
    dormir: (ms) => { t += ms; return Promise.resolve(); },
  };
}

async function conferirSessaoSimulada() {
  const clk = relogio();
  const perfil = PERFIS.saturn;
  const tr = new Conexao.TransporteSimulado(perfil, { dormir: clk.dormir, agora: clk.t });
  const s = new Conexao.Sessao(perfil, tr, { dormir: clk.dormir });
  const soltas = [];
  s.aoOciosa = (l) => soltas.push(l);
  await s.abrir();
  assert(s.identidade && s.identidade.confere && s.identidade.fw === 'seguidor', 'simulado: banner do saturn');
  assert(soltas.some((l) => /botao 1/.test(l)), 'simulado: texto do boot');
  const r = await s.comando('p', { silencio: 0, max: 2000 });
  assert(igual(nomesP(r.join('\n')), perfil.tabela), 'sessao p: mesmos nomes da TABELA');
  const ajuda = await s.comando('?');
  assert(ajuda.some((l) => l.startsWith('comandos:')), 'sessao ?: fecha em comandos:');
  const res = await s.comando('res', { silencio: 0, max: 2000 });
  assert(res.length === 1 && perfil.semPartida.test(res[0]), 'sessao res: nenhuma tentativa');
}

async function conferirFilaEIdentidade() {
  function Falso() {
    this.enviado = [];
    this.aoLinha = function () {};
    this.aoQueda = function () {};
  }
  Falso.prototype.escrever = function (t) { this.enviado.push(t); return Promise.resolve(); };
  Falso.prototype.abrir = async function () {};
  Falso.prototype.fechar = async function () {};
  Falso.prototype.emitir = function (l) { this.aoLinha(l); };

  const t = new Falso();
  const s = new Conexao.Sessao(PERFIS.saturn, t, { dormir: () => Promise.resolve() });
  await s.abrir();
  const ordem = [];
  const p1 = s.comando('?', { fim: (l) => l.startsWith('comandos:'), silencio: 0, max: 2000 });
  p1.then(() => ordem.push(1));
  const p2 = s.comando('p', { fim: (l) => l === 'fim-p', silencio: 0, max: 2000 });
  p2.then(() => ordem.push(2));
  await new Promise((r) => setImmediate(r));
  assert(t.enviado.length === 1 && t.enviado[0] === '?\n', 'fila: so o primeiro comando sai');
  t.emitir('perseguidor 0.1.0 - baseado no EVA-RT (c) EXOTIC TEAM MX, AGPL-3.0');
  assert(s.identidade && s.identidade.confere === false, 'identidade: avisa se nao for o escolhido');
  assert(/perseguidor/.test(Conexao.avisoIdentidade(s.identidade, PERFIS.saturn)), 'identidade: texto do aviso');
  t.emitir('comandos: ?  p');
  await p1;
  await new Promise((r) => setImmediate(r));
  assert(t.enviado.length === 2 && t.enviado[1] === 'p\n', 'fila: o segundo espera o primeiro');
  t.emitir('fim-p');
  await p2;
  assert(igual(ordem, [1, 2]), 'fila: termina na ordem');

  const soltas = [];
  s.aoOciosa = (l) => soltas.push(l);
  t.emitir('pronto: botao 1 = largar');
  assert(soltas.length === 1 && Leitores.espontanea(soltas[0]).tipo === 'pronto', 'ociosa: linha solta vai para espontanea');

  const fluxo = s.fluxo('s', () => {});
  fluxo.parar();
  await fluxo.fim;
  assert(t.enviado.indexOf('s\n') >= 0 && t.enviado[t.enviado.length - 1] === '\n', 'fluxo: manda o comando e a tecla ao parar');
  s.teclar();
  assert(t.enviado[t.enviado.length - 1] === '\n', 'teclar: PARAR manda uma linha');

  const log = s.comando('log', { silencio: 0, max: 2000 });
  await new Promise((r) => setImmediate(r));
  t.emitir('ms,erro,esq,dir,vista,cruz,marcaE,marcaD,reta');
  t.emitir('0,1,2,3,1,0,0,0,0');
  const linhasLog = await log;
  assert(linhasLog.length === 2 && linhasLog[1].startsWith('0,'), 'log: fecha na linha que comeca com 0,');
}

function portaFalsa(boot) {
  const porta = {
    opt: null,
    sinais: 0,
    escrito: [],
    boot: boot ? [new TextEncoder().encode(boot)] : [],
    _wait: null,
    open: async function (opt) { this.opt = opt; },
    setSignals: function () { this.sinais++; return Promise.resolve(); },
    read: function () {
      if (this.boot.length) return Promise.resolve({ value: this.boot.shift(), done: false });
      return new Promise((res) => { this._wait = res; });
    },
    cancel: async function () { if (this._wait) this._wait({ value: undefined, done: true }); },
    close: async function () {},
    readable: null,
    writable: null,
  };
  porta.readable = { getReader: () => porta };
  porta.writable = {
    getWriter: () => ({
      write: (b) => { porta.escrito.push(Buffer.from(b).toString()); return Promise.resolve(); },
      releaseLock: () => {},
      close: async () => {},
    }),
  };
  return porta;
}

async function conferirSerial() {
  const clk = relogio();
  const porta = portaFalsa('seguidor 0.1.0 - baseado no EVA-RT (c) EXOTIC TEAM MX, AGPL-3.0\r\nbotao 1 = calibrar\r\n');
  let pedido = null;
  const serial = { requestPort: async (opt) => { pedido = opt; return porta; } };
  const linhas = [];
  const tr = new Conexao.TransporteSerial(PERFIS.saturn, { serial, dormir: clk.dormir, agora: clk.t });
  tr.aoLinha = (l) => linhas.push(l);
  await tr.abrir();
  assert(pedido && pedido.allowedBluetoothServiceClassIds && pedido.allowedBluetoothServiceClassIds[0] === Conexao.SPP, 'serial: pede o perfil SPP do HC-05');
  assert(porta.opt && porta.opt.baudRate === 115200, 'serial: 115200');
  assert(porta.sinais === 0, 'serial: nao mexe em DTR/RTS no ATmega alem do que o navegador faz ao abrir');
  assert(porta.escrito.length === 0, 'serial saturn: nao manda linha extra no boot');
  assert(linhas.some((l) => l.startsWith('seguidor ')), 'serial saturn: leu o texto do boot');

  const clk2 = relogio();
  const portaQ = portaFalsa('lixo antigo\r\n');
  let pedidoQ = null;
  const serialQ = { requestPort: async (opt) => { pedidoQ = opt; return portaQ; } };
  const trQ = new Conexao.TransporteSerial(PERFIS.qx, { serial: serialQ, dormir: clk2.dormir, agora: clk2.t });
  await trQ.abrir();
  assert(pedidoQ.allowedBluetoothServiceClassIds[0] === Conexao.SPP, 'serial qx: mesmo pedido de porta');
  assert(portaQ.sinais === 0, 'serial qx: nao chama setSignals (DTR/RTS intactos)');
  assert(portaQ.escrito.indexOf('\n') >= 0, 'serial qx: manda uma linha depois do silencio');
  assert(portaQ.opt.baudRate === 115200, 'serial qx: 115200');
}

function bluetoothFalso(opcoes) {
  opcoes = opcoes || {};
  const writes = [];
  let onNotify = null;
  const dev = {
    name: 'Perseguidor-qx',
    gatt: {
      connected: true,
      connect: async () => dev.gatt,
      disconnect: () => { dev.gatt.connected = false; },
      getPrimaryService: async (uuid) => {
        dev.servico = uuid;
        return {
          getCharacteristic: async (u) => {
            if (u === Conexao.NUS_RX) {
              return {
                writeValueWithResponse: async (bytes) => {
                  const buf = Buffer.from(bytes);
                  writes.push(buf);
                  const texto = Buffer.concat(writes).toString();
                  if (texto.indexOf('\n') < 0) return;
                  const resp = opcoes.recusar
                    ? 'mande senha=... antes dos comandos\n'
                    : 'Perseguidor-qx: console liberado (? para ajuda)\n';
                  if (onNotify) onNotify(new TextEncoder().encode(resp));
                },
              };
            }
            return {
              addEventListener: (ev, fn) => {
                onNotify = (bytes) => fn({ target: { value: bytes } });
              },
              startNotifications: async () => {},
            };
          },
        };
      },
    },
    addEventListener: () => {},
  };
  return {
    writes,
    dev,
    requestDevice: async function (opt) { this.pedido = opt; return dev; },
  };
}

async function conferirBle() {
  const bt = bluetoothFalso();
  const tr = new Conexao.TransporteBLE(PERFIS.qx, { bluetooth: bt, senha: '1234' });
  await tr.abrir();
  assert(bt.pedido.filters[0].namePrefix === 'Perseguidor-qx', 'ble: procura Perseguidor-qx');
  assert(bt.pedido.optionalServices[0] === Conexao.NUS, 'ble: servico Nordic UART');
  assert(bt.dev.servico === Conexao.NUS, 'ble: abre o servico NUS');
  const texto = Buffer.concat(bt.writes).toString();
  assert(texto === 'senha=1234\n', 'ble: manda senha=1234');
  assert(bt.writes.length === 1 && bt.writes[0].length === 11, 'ble: a senha cabe num pedaco');
  assert(bt.writes.every((w) => w.length <= Conexao.PEDACO), 'ble: pedacos de no maximo 20');

  await tr.escrever('a'.repeat(45));
  const extra = bt.writes.slice(1).map((w) => w.length);
  assert(igual(extra, [20, 20, 5]), 'ble: escrita longa em pedacos de 20');

  const ruim = bluetoothFalso({ recusar: true });
  const tr2 = new Conexao.TransporteBLE(PERFIS.qx, { bluetooth: ruim, senha: '0000' });
  let recusou = false;
  try { await tr2.abrir(); } catch (e) { recusou = /senha/.test(e.message); }
  assert(recusou, 'ble: senha recusada');
  assert(ruim.dev.gatt.connected === false, 'ble: desconecta se a senha falha');
}

function conferirSimuladoFirmware() {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'conferir_simulado.js')], { encoding: 'utf8' });
  if (r.status !== 0) falha('simulado x firmware\n' + (r.stdout || '') + (r.stderr || ''));
  else ok('simulado x firmware: ' + r.stdout.trim().split('\n').pop());
}

(async () => {
  try {
    conferirLeitores('saturn', 28);
    conferirLeitores('dreamcast', 29);
    conferirLeitores('qx', 26);
    conferirSensores();
    conferirResumos();
    conferirMapaEIr();
    conferirEstadoQx();
    conferirEspontaneas();
    await conferirSessaoSimulada();
    await conferirFilaEIdentidade();
    await conferirSerial();
    await conferirBle();
    conferirSimuladoFirmware();
  } catch (e) {
    falha(e && e.stack ? e.stack : String(e));
  }
  console.log(okN + ' ok, ' + falhas + ' falha(s)');
  if (falhas) process.exit(1);
  console.log('tudo certo');
})();
