/*
 * App dos tres robos (Saturn, Dreamcast e Perseguidor-qx).
 * PC primeiro; no celular as mesmas telas, com as abas embaixo.
 * JavaScript puro, sem build. A conexao esta em js/conexao.js.
 *
 * Licenca AGPL-3.0, como os firmwares.
 */
'use strict';

const $ = (s) => document.querySelector(s);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const guardar = (k, v) => { try { localStorage.setItem('linha.' + k, JSON.stringify(v)); } catch (e) {} };
const ler = (k, padrao) => {
  try { const v = localStorage.getItem('linha.' + k); return v === null ? padrao : JSON.parse(v); } catch (e) { return padrao; }
};

const MAPA_FW = {
  saturn: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  dreamcast: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  qx: [0, 1, 2, 3, 4, 5, 6, 7],
};
const NOTA_MUX = {
  saturn: 'Mapa do firmware (teste de bancada): canais 4–15. O Gerber da barra V1 indica 2–13. Essa diferença ainda não foi decidida.',
  dreamcast: 'Mapa do firmware (teste de bancada): canais 4–15. O Gerber da barra V1 indica 2–13. Essa diferença ainda não foi decidida.',
  qx: 'Mapa do firmware: a QRE-8D está em C0–C7.',
};

const CHEVRON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--fraco)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';

let perfil = null;
let transporte = null;
let sessao = null;
let modo = '';
let valores = {};
let naoSalvo = false;
const tEnvio = {};
let fluxoAtual = null;
let fluxoCmd = '';
let fluxoGeracao = 0;
let fluxoFim = null;
let testeAtivo = null;
let edfTimer = 0;
let estadoLido = {};
let ultimaLeitura = null;
let barraManual = false;
let blocoResumo = null;
let blocoCal = null;
let cruMin = null;
let cruMax = null;
let logCsv = '';
let logDados = [];
let logColunas = [];
const termLinhas = [];
const histCmd = [];
let histI = 0;
let toastT = 0;

function avisar(txt, ms = 2600) {
  const t = $('#toast');
  t.textContent = txt;
  t.hidden = true;
  void t.offsetWidth;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.hidden = true; }, ms);
}

function estado(txt, tipo = '') {
  $('#estadoTxt').textContent = txt;
  $('#estado').className = 'estado ' + tipo;
}

const menos = (n) => (n < 0 ? '−' + Math.abs(n) : String(n));
const comSinal = (n) => (n > 0 ? '+' + n : menos(n));
const virgula = (s) => String(s).replace('.', ',');
const lerNum = (s) => parseFloat(String(s).replace(',', '.').replace('−', '-'));

function termVisivel() {
  return document.body.classList.contains('aba-terminal') || window.matchMedia('(min-width: 1024px)').matches;
}
function termAdd(txt, meu = false) {
  termLinhas.push([txt, meu]);
  if (termLinhas.length > 600) termLinhas.splice(0, termLinhas.length - 600);
  if (termVisivel()) termDesenhar();
}
function termDesenhar() {
  const el = $('#terminal');
  if (!el) return;
  const fim = el.scrollTop + el.clientHeight >= el.scrollHeight - 30;
  el.replaceChildren();
  for (const [t, meu] of termLinhas) {
    const d = document.createElement('div');
    if (meu) d.className = 'eu';
    d.textContent = meu ? '› ' + t : t;
    el.appendChild(d);
  }
  if (fim) el.scrollTop = el.scrollHeight;
}

function escreverDiag() {
  const serial = !!(navigator.serial && navigator.serial.requestPort);
  const ble = !!(navigator.bluetooth && navigator.bluetooth.requestDevice);
  $('#diag').textContent = 'contexto seguro: ' + (window.isSecureContext ? 'sim' : 'não')
    + ' · serial: ' + (serial ? 'sim' : 'não')
    + ' · bluetooth: ' + (ble ? 'sim' : 'não');
  if (!serial && !ble) {
    $('#aviso-api').hidden = false;
    $('#aviso-api').textContent = 'Este navegador não tem Web Serial nem Web Bluetooth. O Simulado funciona. No computador, o Chrome ou o Edge abrem a USB e o HC-05.';
  }
}

function porFoto(img) {
  img.addEventListener('error', function () {
    const fb = img.dataset.fallback;
    if (fb && img.getAttribute('src') !== fb) img.src = fb;
  });
}

function montarEscolha() {
  const raiz = $('#escolha-robos');
  raiz.replaceChildren();
  const serialOk = !!(navigator.serial && navigator.serial.requestPort);
  const bleOk = !!(navigator.bluetooth && navigator.bluetooth.requestDevice);
  for (const id of ['saturn', 'dreamcast', 'qx']) {
    const p = PERFIS[id];
    const card = document.createElement('article');
    card.className = 'cartao cartao-robo';
    card.style.borderTop = '3px solid ' + p.cor;
    const img = document.createElement('img');
    img.className = 'foto-robo';
    img.alt = 'Desenho de ' + p.nome;
    img.dataset.fallback = p.foto;
    porFoto(img);
    img.src = 'img/fotos/' + p.id + '.jpg';
    card.appendChild(img);
    const h = document.createElement('h2');
    h.textContent = p.nome;
    card.appendChild(h);
    const tipo = document.createElement('p');
    tipo.className = 'dica';
    tipo.textContent = p.tipo + ' · ' + p.descricao;
    card.appendChild(tipo);
    const modos = document.createElement('div');
    modos.className = 'modos';
    const lista = [];
    if (p.conexoes.indexOf('serial') >= 0) lista.push(['serial', 'USB ou HC-05', serialOk, 'Este navegador não tem Web Serial.']);
    if (p.conexoes.indexOf('ble') >= 0) lista.push(['ble', 'Bluetooth LE', bleOk, 'Este navegador não tem Web Bluetooth.']);
    lista.push(['simulado', 'Simulado', true, '']);
    for (const [m, rot, pode, titulo] of lista) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.robo = id;
      b.dataset.modo = m;
      b.textContent = rot;
      if (m === 'simulado') b.classList.add('primario');
      if (!pode) { b.disabled = true; b.title = titulo; }
      b.addEventListener('click', () => entrar(id, m));
      modos.appendChild(b);
    }
    card.appendChild(modos);
    raiz.appendChild(card);
  }
}

async function entrar(id, m) {
  document.querySelectorAll('#escolha-robos button').forEach((b) => { b.disabled = true; });
  try {
    perfil = PERFIS[id];
    modo = m;
    valores = {};
    estadoLido = {};
    ultimaLeitura = null;
    barraManual = false;
    blocoResumo = null;
    blocoCal = null;
    cruMin = cruMax = null;
    logDados = [];
    logColunas = perfil.log.slice();
    if (m === 'serial') transporte = new Conexao.TransporteSerial(perfil);
    else if (m === 'ble') transporte = new Conexao.TransporteBLE(perfil, { senha: ler('senha', '1234') });
    else transporte = new Conexao.TransporteSimulado(perfil);
    sessao = new Conexao.Sessao(perfil, transporte);
    ligarSessao();
    await sessao.abrir();
    mostrarApp();
    await lerTudo();
    avisar('Conectado. Parâmetros lidos do robô.');
  } catch (e) {
    try { if (sessao) await sessao.fechar(); } catch (e2) {}
    sessao = null;
    transporte = null;
    perfil = null;
    if (!e || e.name !== 'NotFoundError') avisar((e && e.message) || 'Não foi possível conectar.', 4000);
    montarEscolha();
  }
}

function ligarSessao() {
  sessao.aoLinha = (l) => { if (l !== '') termAdd(l); };
  sessao.aoEnviado = (cmd) => termAdd(cmd, true);
  sessao.aoOciosa = linhaOciosa;
  sessao.aoIdentidade = (info) => {
    const txt = Conexao.avisoIdentidade(info, perfil);
    $('#aviso-id').hidden = !txt;
    $('#aviso-id').textContent = txt;
  };
  sessao.aoQueda = () => {
    estado('desconectado', 'erro');
    fluxoAtual = null;
    fluxoCmd = '';
    atualizarBotaoConectar();
  };
}

function mostrarApp() {
  $('#tela-escolha').hidden = true;
  $('#app').hidden = false;
  document.body.classList.add('com-app');
  $('#titulo').textContent = perfil.nome;
  document.title = perfil.nome + ' · Robôs de linha';
  const foto = $('#foto-topo');
  foto.alt = perfil.nome;
  foto.dataset.fallback = perfil.foto;
  foto.src = 'img/fotos/' + perfil.id + '.jpg';
  $('#painel-sim').hidden = modo !== 'simulado';
  $('#cartao-arena').hidden = !perfil.recursos.arena;
  $('#cartao-batcal').hidden = !perfil.recursos.bateria;
  $('#bloco-linha').hidden = !perfil.recursos.cor;
  $('#bloco-leitura').hidden = !perfil.recursos.leitura;
  $('#bloco-bateria').hidden = !perfil.recursos.bateria;
  $('#fE').hidden = !perfil.recursos.marcas;
  $('#fD').hidden = !perfil.recursos.marcas;
  $('#nota-mux').textContent = NOTA_MUX[perfil.id] || '';
  $('#cru-mapa').textContent = 'Mapa do firmware: ' + (MAPA_FW[perfil.id] || []).map((c) => 'C' + c).join(' ');
  $('#leg-marca-txt').textContent = perfil.recursos.marcas ? 'cruzamento' : 'faixa';
  $('#selBarra').value = perfil.barra;
  $('#nota-furos').hidden = perfil.barra !== 'qre8d';
  const ul = $('#avisos');
  ul.replaceChildren();
  for (const a of perfil.avisos || []) {
    const li = document.createElement('li');
    li.textContent = a;
    ul.appendChild(li);
  }
  $('#cartao-avisos').hidden = !(perfil.avisos && perfil.avisos.length);
  montarParametros();
  montarTestes();
  desenharBarra(perfil.barra, null);
  listarPerfis();
  mostrarHistorico();
  atualizarBotaoConectar();
  atualizarTrava();
  estado('conectado · ' + (modo === 'simulado' ? 'simulado' : perfil.curto), 'ok');
  const aba = ler('aba.' + perfil.id, 'ajustes');
  trocarAba(aba === 'terminal' ? 'terminal' : aba);
}

function atualizarBotaoConectar() {
  const b = $('#btConectar');
  const on = !!(sessao && sessao.pronto);
  b.textContent = on ? 'Desconectar' : 'Reconectar';
  b.classList.toggle('primario', !on);
}

async function reconectar() {
  if (sessao && sessao.pronto) {
    if (fluxoAtual) fluxoAtual.parar();
    await sessao.fechar();
    estado('desconectado');
    atualizarBotaoConectar();
    return;
  }
  try {
    if (modo === 'serial') transporte = new Conexao.TransporteSerial(perfil);
    else if (modo === 'ble') transporte = new Conexao.TransporteBLE(perfil, { senha: $('#inSenha').value.trim() || '1234' });
    else transporte = new Conexao.TransporteSimulado(perfil);
    sessao = new Conexao.Sessao(perfil, transporte);
    ligarSessao();
    estado('conectando…', 'meio');
    await sessao.abrir();
    estado('conectado · ' + (modo === 'simulado' ? 'simulado' : perfil.curto), 'ok');
    await lerTudo();
    avisar('Conectado de novo.');
  } catch (e) {
    if (!e || e.name !== 'NotFoundError') avisar((e && e.message) || 'Não reconectou.', 4000);
    estado('desconectado', 'erro');
  }
  atualizarBotaoConectar();
}

async function trocarRobo() {
  if (fluxoAtual) fluxoAtual.parar();
  if (edfTimer) clearInterval(edfTimer);
  try { if (sessao) await sessao.fechar(); } catch (e) {}
  sessao = null;
  transporte = null;
  perfil = null;
  termLinhas.length = 0;
  $('#app').hidden = true;
  $('#tela-escolha').hidden = false;
  document.body.classList.remove('com-app', 'aba-terminal');
  document.title = 'Robôs de linha';
  montarEscolha();
}

function formatar(def, v) {
  return def.decimais ? Number(v).toFixed(def.decimais).replace(/0+$/, '').replace(/\.$/, '') : String(Math.round(v));
}
function exibir(def, v) { return virgula(formatar(def, v)); }

function montarParametros() {
  const raiz = $('#grupos');
  raiz.replaceChildren();
  for (const g of perfil.grupos) {
    const d = document.createElement('details');
    d.className = 'cartao grupo';
    d.open = g.aberto;
    d.innerHTML = `<summary><h2></h2><span class="ponto-grupo"></span>${CHEVRON}</summary><div class="params"></div>`;
    d.querySelector('h2').textContent = g.titulo;
    const caixa = d.querySelector('.params');
    for (const [nome] of g.params) {
      const def = perfil.def[nome];
      const div = document.createElement('div');
      div.className = 'param';
      div.id = 'p-' + nome;
      div.innerHTML = `
        <div class="param-txt"><div class="param-nome"></div><div class="param-desc"></div></div>
        <div class="passo">
          <button type="button" data-d="-1"></button>
          <input type="text" inputmode="decimal" autocomplete="off">
          <button type="button" data-d="1"></button>
        </div>`;
      div.querySelector('.param-nome').textContent = nome;
      div.querySelector('.param-desc').textContent = def.txt;
      const menosBt = div.querySelector('[data-d="-1"]');
      const maisBt = div.querySelector('[data-d="1"]');
      menosBt.textContent = '−';
      maisBt.textContent = '+';
      menosBt.setAttribute('aria-label', 'diminuir ' + nome);
      maisBt.setAttribute('aria-label', 'aumentar ' + nome);
      const inp = div.querySelector('input');
      inp.setAttribute('aria-label', nome);
      div.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        const atual = lerNum(inp.value);
        let v = (isNaN(atual) ? def.min : atual) + Number(b.dataset.d) * def.passo;
        v = Math.min(def.max, Math.max(def.min, v));
        inp.value = exibir(def, v);
        programarEnvio(nome, 500);
      }));
      inp.addEventListener('input', () => programarEnvio(nome, 1200));
      inp.addEventListener('change', () => programarEnvio(nome, 0));
      caixa.appendChild(div);
    }
    raiz.appendChild(d);
  }
}

function mostrarValor(nome, v) {
  const div = document.getElementById('p-' + nome);
  if (!div) return;
  const inp = div.querySelector('input');
  if (document.activeElement !== inp) inp.value = exibir(perfil.def[nome], v);
}
function marcar(nome, cls) {
  const div = document.getElementById('p-' + nome);
  if (!div) return;
  div.className = 'param ' + cls;
  const g = div.closest('details');
  g.classList.toggle('tem-mudanca', !!g.querySelector('.param.mudou, .param.ok, .param.falhou'));
}
function programarEnvio(nome, ms) {
  marcar(nome, 'mudou');
  clearTimeout(tEnvio[nome]);
  tEnvio[nome] = setTimeout(() => enviarParametro(nome), ms);
}
function marcarNaoSalvo(sim) {
  naoSalvo = sim;
  $('#btSalvar').classList.toggle('pendente', sim);
  $('#dicaNaoSalvo').hidden = !sim;
  $('#dicaSalvo').hidden = sim;
}

async function enviarParametro(nome, silencioso = false) {
  const def = perfil.def[nome];
  const inp = document.querySelector('#p-' + nome + ' input');
  const v = lerNum(inp.value);
  if (isNaN(v) || v < def.min || v > def.max) {
    marcar(nome, 'falhou');
    if (!silencioso) avisar(nome + ': de ' + def.min + ' a ' + def.max);
    return false;
  }
  if (valores[nome] !== undefined && Math.abs(valores[nome] - v) < 1e-6) { marcar(nome, ''); return true; }
  try {
    const r = await sessao.comando(nome + '=' + formatar(def, v), {
      fim: (l) => l.startsWith(nome + '=') || /desconhecido|fora da faixa/.test(l), max: 2500,
    });
    const lido = Leitores.pares(r, perfil.def)[nome];
    if (lido === undefined) throw new Error(r.join(' ') || 'sem resposta');
    valores[nome] = lido;
    mostrarValor(nome, lido);
    marcar(nome, 'ok');
    marcarNaoSalvo(true);
    if (['nivel', 'vel', 'reta', 'passo', 'vent', 'vpasso'].indexOf(nome) >= 0 && !silencioso) lerEstado().catch(() => {});
    return true;
  } catch (e) {
    marcar(nome, 'falhou');
    if (!silencioso) avisar(nome + ': ' + e.message);
    return false;
  }
}

async function lerParametros() {
  const r = await sessao.comando('p', {
    fim: (l, ls) => Object.keys(Leitores.pares(ls, perfil.def)).length >= perfil.ordem.length,
    max: 4000,
  });
  const pares = Leitores.pares(r, perfil.def);
  for (const nome of perfil.ordem) {
    if (pares[nome] == null) continue;
    valores[nome] = pares[nome];
    mostrarValor(nome, pares[nome]);
    marcar(nome, '');
  }
}

function aplicarNivel(n) {
  $('#rNivel').textContent = String(n.n);
  let sub = 'curva ' + n.curva + ' · reta ' + n.reta + ' · ' + perfil.palavra.ventoinha + ' ' + n.vent;
  if (n.us) sub += ' (' + n.us + ' µs)';
  $('#rNivelSub').textContent = sub;
}
function aplicarArena(a) {
  $('#inArena').value = String(a.n);
  $('#rArena').textContent = 'Arena gravada: ' + a.n + (a.padrao ? ' (padrão, nunca programada)' : '') + '.';
}
function aplicarEstado(e) {
  estadoLido = e;
  if (e.calibracao) {
    const mapa = { ok: ['ok', 'barra calibrada'], falta: ['falta', 'botão 1 calibra'], gravada: ['gravada', 'botão 2 para usar'] };
    const par = mapa[e.calibracao] || [e.calibracao, ''];
    $('#rCal').textContent = par[0];
    $('#rCal').style.color = e.calibracao === 'ok' ? 'var(--ok)' : 'var(--alerta-txt)';
    $('#rCalSub').textContent = par[1];
  }
  if (e.linha) {
    $('#bloco-linha').hidden = false;
    $('#rLinha').textContent = e.linha;
    $('#rLinhaSub').textContent = e.linha === 'branca' ? 'fundo preto' : 'fundo branco';
  }
  if (e.nivel) aplicarNivel(e.nivel);
  if (e.leitura) {
    $('#bloco-leitura').hidden = false;
    $('#rLeitura').textContent = e.leitura.us + ' µs';
    $('#rLeitura').style.color = e.leitura.lenta ? 'var(--perigo-txt)' : '';
    $('#rLeituraSub').textContent = 'máx ' + e.leitura.max + ' de ' + e.leitura.ciclo + (e.leitura.lenta ? ' (lenta)' : '');
  }
  if (e.arena) aplicarArena(e.arena);
  if (e.bateria) {
    $('#bloco-bateria').hidden = false;
    $('#rBat').textContent = e.bateria.mv + ' mV';
    $('#rBat').style.color = e.bateria.baixa ? 'var(--perigo-txt)' : '';
    $('#rBatSub').textContent = 'fator ' + virgula(e.bateria.fator) + (e.bateria.baixa ? ' · baixa' : '');
    $('#batcalLido').textContent = 'O robô leu ' + e.bateria.mv + ' mV com batcal ' + (valores.batcal != null ? valores.batcal : '—') + '.';
  }
  if (e.fw) $('#versao').textContent = 'Firmware: ' + e.fw + ' ' + (e.versao || '');
}

async function lerEstado() {
  const r = await sessao.comando('?', { max: 5000 });
  aplicarEstado(Leitores.estado(r));
}
async function lerTudo() {
  await lerParametros();
  await lerEstado();
  marcarNaoSalvo(false);
}

function chavePerfis() { return 'perfis.' + perfil.id; }
function perfis() { return ler(chavePerfis(), {}); }
function listarPerfis(sel) {
  const s = $('#selPerfil');
  const nomes = Object.keys(perfis()).sort();
  s.replaceChildren();
  if (!nomes.length) {
    const o = document.createElement('option');
    o.value = '';
    o.textContent = '(nenhum perfil)';
    s.appendChild(o);
  }
  for (const n of nomes) {
    const o = document.createElement('option');
    o.value = n;
    o.textContent = n;
    s.appendChild(o);
  }
  if (sel) s.value = sel;
}

function linhaOciosa(l) {
  if (/^fim: /.test(l)) {
    blocoResumo = [l];
    if (perfil.semPartida.test(l)) fecharResumo();
    return;
  }
  if (blocoResumo) {
    blocoResumo.push(l);
    if (perfil.fimResumo.test(l)) fecharResumo();
    return;
  }
  if (/^(canal\tmin\tmax|sensor\tcanal\tmin\tmax)/.test(l)) { blocoCal = [l]; return; }
  if (blocoCal) {
    if (/^(S\d+|marca [ED])\t/.test(l)) { blocoCal.push(l); return; }
    mostrarCalibracao(Leitores.calibracao(blocoCal));
    blocoCal = null;
  }
  const ev = Leitores.espontanea(l);
  if (!ev) return;
  if (ev.tipo === 'calibrando') avisar('Calibrando…');
  if (ev.tipo === 'calibrado') {
    $('#rCal').textContent = 'ok';
    $('#rCal').style.color = 'var(--ok)';
    $('#rCalSub').textContent = 'barra calibrada';
    avisar('Calibração aceita.');
  }
  if (ev.tipo === 'nivel') aplicarNivel(ev.nivel);
  if (ev.tipo === 'arena') aplicarArena(ev.arena);
  if (ev.tipo === 'largadaAuto') avisar(ev.texto, 6000);
  if (ev.tipo === 'bateriaBaixa') avisar('Bateria baixa: ' + ev.mv + ' mV', 5000);
  if (ev.tipo === 'partidaIgnorada') avisar('Partida ignorada: calibre antes.', 4000);
  if (ev.tipo === 'rejeitada' || ev.tipo === 'semCalibracao') avisar(ev.texto, 4000);
}

function desenharBarra(qual, leitura) {
  const g = GEOMETRIA[qual];
  const svg = $('#barra-svg');
  if (!g || !svg) return;
  $('#barra-nome').textContent = g.nome;
  const pts = g.contorno.concat(g.sensores);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of pts) {
    if (p[0] < minX) minX = p[0];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  const margem = Math.max(8, (g.passo || 8) * 1.1);
  minX -= margem; maxX += margem; minY -= margem * 1.8; maxY += margem * 0.6;
  const W = maxX - minX;
  const H = maxY - minY;
  const sx = (x) => x - minX;
  const sy = (y) => maxY - y;
  let d = '';
  g.contorno.forEach((p, i) => { d += (i ? 'L' : 'M') + sx(p[0]).toFixed(2) + ' ' + sy(p[1]).toFixed(2) + ' '; });
  let s = '<path class="contorno" d="' + d + 'Z"/>';
  const raio = Math.max(1.5, g.passo * 0.26);
  g.sensores.forEach((p, i) => {
    const v = leitura && leitura.valores ? leitura.valores[i] : null;
    const on = v != null && v > 128;
    const op = v == null ? 0.55 : (0.35 + 0.65 * Math.max(0, Math.min(1, v / 255))).toFixed(2);
    s += '<circle class="sensor' + (on ? ' on' : '') + '" cx="' + sx(p[0]).toFixed(2) + '" cy="' + sy(p[1]).toFixed(2) + '" r="' + raio.toFixed(2) + '" style="opacity:' + op + '"/>';
    const rotulo = v == null ? 'S' + i : String(v);
    const cls = v == null ? 'sensor-nome' : 'sensor-valor';
    s += '<text class="' + cls + '" x="' + sx(p[0]).toFixed(2) + '" y="' + (sy(p[1]) - raio - 1.1).toFixed(2) + '">' + rotulo + '</text>';
  });
  g.furos.forEach((f) => {
    s += '<circle class="furo" cx="' + sx(f[0]).toFixed(2) + '" cy="' + sy(f[1]).toFixed(2) + '" r="' + (f[2] / 2).toFixed(2) + '"/>';
  });
  svg.setAttribute('viewBox', '0 0 ' + W.toFixed(2) + ' ' + H.toFixed(2));
  svg.innerHTML = s;
}

function pintarFlag(id, ligado) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.toggle('ligado', !!ligado);
}
function linhaSensores(l) {
  if (/calibre antes/.test(l)) {
    $('#sAviso').textContent = 'O robô não está calibrado: botão 1 calibra (ou botão 2 para a calibração gravada).';
    if (fluxoAtual) fluxoAtual.parar();
    return;
  }
  const s = Leitores.sensores(l);
  if (!s) return;
  ultimaLeitura = s;
  if (!barraManual) {
    const qual = s.valores.length === 8 ? 'qre8d' : s.valores.length === 12 ? 'v1' : $('#selBarra').value;
    if ($('#selBarra').value !== qual) $('#selBarra').value = qual;
  }
  const qual = $('#selBarra').value;
  $('#nota-furos').hidden = qual !== 'qre8d';
  desenharBarra(qual, s);
  $('#sErro').textContent = comSinal(s.erro);
  const erroMax = perfil.erroMax;
  $('#erroEscalaEsq').textContent = '−' + erroMax;
  $('#erroEscalaDir').textContent = '+' + erroMax;
  $('#erroMarca').style.left = (50 + Math.max(-1, Math.min(1, s.erro / erroMax)) * 50) + '%';
  pintarFlag('fL', s.vista);
  pintarFlag('fX', s.cruz);
  const marcas = s.marcas || perfil.recursos.marcas;
  $('#fE').hidden = !marcas;
  $('#fD').hidden = !marcas;
  if (marcas) { pintarFlag('fE', s.marcaE); pintarFlag('fD', s.marcaD); }
  $('#sVista').textContent = s.vista ? 'vista' : 'perdida';
  $('#sVista').style.color = s.vista ? 'var(--ok)' : 'var(--perigo-txt)';
  $('#sCruz').textContent = s.cruz ? 'sim' : 'não';
  $('#sAviso').textContent = '';
}

function mostrarSensoresVivo(sim) {
  const bt = $('#btSensores');
  bt.textContent = sim ? 'Parar' : 'Começar';
  bt.classList.toggle('primario', !sim);
  $('#aoVivo').hidden = !sim;
}

function linhaCru(l) {
  const c = Leitores.cru(l);
  if (!c) return;
  if (!cruMin) {
    cruMin = c.canais.slice();
    cruMax = c.canais.slice();
  } else {
    c.canais.forEach((v, i) => {
      if (v < cruMin[i]) cruMin[i] = v;
      if (v > cruMax[i]) cruMax[i] = v;
    });
  }
  const limiar = perfil.id === 'qx' ? 200 : 40;
  const variaram = [];
  for (let i = 0; i < 16; i++) if (cruMax[i] - cruMin[i] > limiar) variaram.push(i);
  const mapa = MAPA_FW[perfil.id] || [];
  const bate = variaram.length === mapa.length && variaram.every((n, i) => n === mapa[i]);
  $('#cru-ativos').textContent = variaram.length
    ? 'Variaram: ' + variaram.map((n) => 'C' + n).join(' ')
    : 'Ainda nenhum canal variou acima do ruído.';
  $('#cru-mapa').textContent = 'Mapa do firmware: ' + mapa.map((n) => 'C' + n).join(' ')
    + (variaram.length ? (bate ? ' — bate com o que variou.' : ' — não bate com o que variou.') : '');
  const tb = $('#tabela-cru');
  tb.replaceChildren();
  const hr = document.createElement('tr');
  const vr = document.createElement('tr');
  for (let i = 0; i < 16; i++) {
    const th = document.createElement('th');
    th.textContent = 'C' + i;
    const td = document.createElement('td');
    td.textContent = String(c.canais[i]);
    if (variaram.indexOf(i) >= 0) { th.className = 'ativo'; td.className = 'ativo'; }
    hr.appendChild(th);
    vr.appendChild(td);
  }
  tb.appendChild(hr);
  tb.appendChild(vr);
}

function mostrarCalibracao(itens) {
  const tb = $('#tabela-cal');
  tb.replaceChildren();
  if (!itens.length) return;
  const hr = document.createElement('tr');
  const cols = itens[0].canal != null ? ['sensor', 'canal', 'mín', 'máx', 'delta'] : ['sensor', 'mín', 'máx', 'delta'];
  for (const c of cols) {
    const th = document.createElement('th');
    th.textContent = c;
    hr.appendChild(th);
  }
  tb.appendChild(hr);
  for (const it of itens) {
    const tr = document.createElement('tr');
    const cels = it.canal != null ? [it.nome, 'C' + it.canal, it.min, it.max, it.delta] : [it.nome, it.min, it.max, it.delta];
    cels.forEach((v) => {
      const td = document.createElement('td');
      td.textContent = String(v);
      tr.appendChild(td);
    });
    if (it.semContraste) {
      const td = document.createElement('td');
      td.textContent = 'sem contraste';
      tr.appendChild(td);
    }
    tb.appendChild(tr);
  }
}

async function alternarFluxo(cmd, aoLinha, aoFim) {
  if (fluxoAtual && fluxoCmd === cmd) { fluxoAtual.parar(); return; }
  if (fluxoAtual) fluxoAtual.parar();
  if (fluxoFim) fluxoFim();
  const ger = ++fluxoGeracao;
  fluxoCmd = cmd;
  fluxoFim = aoFim || null;
  const f = sessao.fluxo(cmd, aoLinha);
  fluxoAtual = f;
  try { await f.fim; } catch (e) { if (ger === fluxoGeracao) avisar(e.message); }
  if (ger !== fluxoGeracao) return;
  fluxoAtual = null;
  fluxoCmd = '';
  fluxoFim = null;
  if (aoFim) aoFim();
}

function resumoVazio(txt) {
  $('#resumoVazio').textContent = txt;
  $('#resumoVazio').hidden = false;
  $('#resumoDados').hidden = true;
  $('#rFim').hidden = true;
}
function mostrarResumo(r) {
  if (!r || r.nenhuma || (r.vazio && !r.motivo)) {
    resumoVazio(r && r.nenhuma ? 'Nenhuma ' + perfil.palavra.partida + ' desde que o robô ligou.' : 'Sem resposta do robô.');
    return;
  }
  $('#resumoVazio').hidden = true;
  $('#resumoDados').hidden = false;
  $('#rFim').hidden = false;
  $('#rFim').textContent = r.texto || r.motivo || '';
  if (r.voltaS != null) {
    $('#rAndouRot').textContent = 'Volta';
    $('#rAndou').textContent = virgula(r.voltaS.toFixed(3));
    $('#rLinhas').textContent = virgula(Number(r.totalS).toFixed(3));
    $('#rLinhasSub').textContent = 's no total';
  } else {
    $('#rAndouRot').textContent = 'Andou';
    $('#rAndou').textContent = r.totalS != null ? virgula(Number(r.totalS).toFixed(1)) : '—';
    $('#rLinhas').textContent = r.linhasPartida != null ? String(r.linhasPartida) : '—';
    $('#rLinhasSub').textContent = r.voltas != null ? '~' + r.voltas + (r.voltas === 1 ? ' volta' : ' voltas') : '';
  }
  $('#rPwm').textContent = (r.curva != null ? r.curva : '—') + ' · ' + (r.reta != null ? r.reta : '—');
  $('#rPwmSub').textContent = perfil.palavra.ventoinha + ' ' + (r.vent != null ? r.vent : '—');
  $('#rEmReta').textContent = r.emRetaPct != null ? r.emRetaPct + ' %' : '—';
  $('#rErroMax').textContent = r.erroMax != null ? String(r.erroMax) : '—';
  $('#rSemLinha').textContent = r.semLinhaMs != null ? r.semLinhaMs + ' ms' : '—';
  $('#bloco-marcas').hidden = r.marcasE == null;
  if (r.marcasE != null) $('#rMarcas').textContent = r.marcasE + ' / ' + r.marcasD + ' · ' + r.cruzamentos;
  $('#rCiclo').textContent = r.cicloMaxUs != null ? r.cicloMaxUs + ' µs' : '—';
  $('#rCicloSub').textContent = r.periodoUs ? 'de ' + r.periodoUs : '';
  $('#rAtrasados').textContent = r.atrasados != null ? String(r.atrasados) : '—';
  $('#rAtrasados').style.color = r.atrasados ? 'var(--perigo-txt)' : 'var(--ok)';
  $('#bloco-res-bat').hidden = !r.bateria;
  if (r.bateria) $('#rResBat').textContent = r.bateria.mv + ' mV';
}
function fecharResumo() {
  const r = Leitores.resumo(blocoResumo || []);
  blocoResumo = null;
  mostrarResumo(r);
  if (r && !r.nenhuma && r.motivo) guardarHistorico(r);
}
function guardarHistorico(r) {
  const h = ler('hist.' + perfil.id, []);
  h.unshift({
    t: Date.now(),
    motivo: r.texto || r.motivo,
    total: r.totalS,
    volta: r.voltaS,
    linhas: r.linhasPartida,
  });
  guardar('hist.' + perfil.id, h.slice(0, 20));
  mostrarHistorico();
}
function mostrarHistorico() {
  const ul = $('#historico');
  const h = perfil ? ler('hist.' + perfil.id, []) : [];
  ul.replaceChildren();
  $('#historicoVazio').hidden = h.length > 0;
  for (const item of h) {
    const li = document.createElement('li');
    const quando = new Date(item.t);
    const tempo = item.volta != null ? 'volta ' + item.volta + ' s' : (item.total != null ? item.total + ' s' : '');
    li.textContent = quando.toLocaleString('pt-BR') + ' · ' + (item.motivo || '') + (tempo ? ' · ' + tempo : '');
    ul.appendChild(li);
  }
}

function desenharGrafico() {
  const svg = $('#grafico');
  if (!svg || !perfil) return;
  const W = Math.round(svg.getBoundingClientRect().width);
  if (!W) return;
  const H = 292, L = 44, R = 6;
  const cols = logColunas.length ? logColunas : perfil.log;
  const iErro = Math.max(0, cols.indexOf('erro'));
  const iEsq = Math.max(0, cols.indexOf('esq'));
  const iDir = Math.max(0, cols.indexOf('dir'));
  const iVista = cols.indexOf('vista');
  const iMarca = cols.indexOf('faixa') >= 0 ? cols.indexOf('faixa') : cols.indexOf('cruz');
  const erroMax = perfil.erroMax;
  const pA = { y: 22, h: 110, min: -erroMax, max: erroMax, tit: 'ERRO' };
  const pB = { y: 162, h: 110, min: -255, max: 255, tit: 'PWM DAS RODAS' };
  const f = (n) => n.toFixed(1);
  const n = logDados.length;
  const t0 = n ? logDados[0][0] : -2400, t1 = n ? logDados[n - 1][0] : 0;
  const x = (t) => L + (t - t0) / ((t1 - t0) || 1) * (W - L - R);
  const y = (p, v) => p.y + (1 - (Math.max(p.min, Math.min(p.max, v)) - p.min) / (p.max - p.min)) * p.h;
  const moldura = [pA, pB].map((p) => 'M' + L + ' ' + p.y + 'H' + (W - R) + 'V' + (p.y + p.h) + 'H' + L + 'Z').join('');
  let s = '<path class="painel" d="' + moldura + '"/>';
  let sem = '';
  if (iVista >= 0) {
    for (let i = 0; i < n; i++) {
      if (logDados[i][iVista] !== 0) continue;
      let j = i;
      while (j + 1 < n && logDados[j + 1][iVista] === 0) j++;
      const xa = x(logDados[i][0]);
      const xb = j + 1 < n ? x(logDados[j + 1][0]) : Math.min(W - R, x(logDados[j][0]) + 2);
      for (const p of [pA, pB]) sem += 'M' + f(xa) + ' ' + p.y + 'H' + f(Math.max(xb, xa + 2)) + 'V' + (p.y + p.h) + 'H' + f(xa) + 'Z';
      i = j;
    }
  }
  if (sem) s += '<path class="sem" d="' + sem + '"/>';
  s += '<path class="moldura" d="' + moldura + '"/>';
  if (n) s += '<path class="zero" d="' + [pA, pB].map((p) => 'M' + L + ' ' + f(y(p, 0)) + 'H' + (W - R)).join('') + '"/>';
  if (n && iMarca >= 0) {
    const marca = logDados.filter((a) => a[iMarca]).map((a) => 'M' + f(x(a[0])) + ' ' + (pA.y + 1) + 'V' + (pA.y + 9)).join('');
    if (marca) s += '<path class="faixa" d="' + marca + '"/>';
  }
  const serie = (p, col, cls) => '<path class="serie ' + cls + '" d="' + logDados.map((a, i) => (i ? 'L' : 'M') + f(x(a[0])) + ' ' + f(y(p, a[col]))).join('') + '"/>';
  if (n) s += serie(pA, iErro, 'erro') + serie(pB, iEsq, 'esq') + serie(pB, iDir, 'dir');
  for (const p of [pA, pB]) {
    s += '<text class="tit" x="' + L + '" y="' + (p.y - 9) + '">' + p.tit + '</text>';
    s += '<text class="fim" x="' + (L - 5) + '" y="' + (p.y + 8) + '">' + p.max + '</text>';
    s += '<text class="fim" x="' + (L - 5) + '" y="' + f(y(p, 0) + 3) + '">0</text>';
    s += '<text class="fim" x="' + (L - 5) + '" y="' + (p.y + p.h) + '">' + menos(p.min) + '</text>';
  }
  s += '<text x="' + L + '" y="' + (H - 3) + '">' + menos(Number((t0 / 1000).toFixed(1))).replace('.', ',') + ' s</text>';
  s += '<text class="fim" x="' + (W - R) + '" y="' + (H - 3) + '">fim</text>';
  if (!n) {
    const cx = (L + W - R) / 2, cy = pA.y + pA.h / 2;
    s += '<text class="vazio" x="' + cx + '" y="' + (cy - 3) + '">Toque em “Ler registro”</text>';
    s += '<text class="vazio" x="' + cx + '" y="' + (cy + 14) + '">depois de uma partida.</text>';
  }
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.innerHTML = s;
}

function montarTestes() {
  const raiz = $('#lista-testes');
  raiz.replaceChildren();
  for (const t of perfil.testes) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.acao = t.cmd;
    if (t.perigo) b.dataset.perigo = '1';
    if (t.edf) b.classList.add('perigo');
    const nome = document.createElement('span');
    nome.className = 't';
    nome.textContent = t.rotulo;
    const sub = document.createElement('small');
    sub.textContent = t.sub;
    b.appendChild(nome);
    b.appendChild(sub);
    raiz.appendChild(b);
  }
}
function atualizarTrava() {
  const on = $('#trava').checked;
  document.querySelectorAll('[data-perigo]').forEach((b) => { b.disabled = !on; });
}
function saidaTeste(txt, limpar = false) {
  const el = $('#saidaTeste');
  if (limpar) el.textContent = '';
  if (txt) el.textContent += txt + '\n';
  el.scrollTop = el.scrollHeight;
}
async function rodarTeste(bt, acao) {
  if (testeAtivo) return avisar('Pare o teste em andamento antes.');
  testeAtivo = bt;
  bt.classList.add('ativo');
  const nome = bt.querySelector('.t');
  $('#saidaNome').textContent = nome ? nome.textContent : '';
  try { await acao(); } finally {
    bt.classList.remove('ativo');
    testeAtivo = null;
  }
}
async function acaoTeste(cmd) {
  const t = perfil.testes.find((x) => x.cmd === cmd);
  if (!t) return;
  if (t.perigo && !$('#trava').checked) return avisar('Ligue a trava de segurança.');
  if (fluxoAtual) return avisar('Pare o teste em andamento antes.');
  saidaTeste('', true);
  if (t.fluxo) {
    $('#btParar').hidden = false;
    if (t.cmd === 'r') { cruMin = null; cruMax = null; }
    await alternarFluxo(t.cmd, (l) => {
      saidaTeste(l);
      if (t.cmd === 'r') linhaCru(l);
    }, () => { $('#btParar').hidden = true; });
    return;
  }
  if (t.edf) {
    $('#btParar').hidden = false;
    edfTimer = setInterval(() => { if (sessao) sessao.teclar(); }, 700);
    try {
      await sessao.comando('edf', {
        fim: (l) => /EDF desligada/.test(l), silencio: 0, max: t.max || 25000,
        aoLinha: (l) => saidaTeste(l),
      });
    } finally {
      clearInterval(edfTimer);
      edfTimer = 0;
      $('#btParar').hidden = true;
    }
    return;
  }
  const linhas = await sessao.comando(t.cmd, {
    fim: (l) => t.fim && t.fim.test(l),
    silencio: t.fim ? 0 : 700,
    max: t.max || 15000,
    aoLinha: (l) => saidaTeste(l),
    depoisMs: t.depoisMs || 0,
  });
  if (t.cmd === 'm') {
    const mapa = Leitores.mapa(linhas);
    if (mapa.confere === false) saidaTeste('Não conferiu com o mapa do firmware.');
  }
  if (t.cmd === 'cor') await lerEstado();
}

async function calibrarBat() {
  const medido = Number($('#inBatMedido').value);
  const lido = estadoLido.bateria && estadoLido.bateria.mv;
  const bat = valores.batcal;
  const def = perfil.def.batcal;
  if (!lido || bat == null) return avisar('Leia a bateria do robô primeiro.');
  if (!(medido >= 3000 && medido <= 9000)) return avisar('Digite a tensão medida, em mV.');
  const novo = Math.round(bat * medido / lido);
  if (novo < def.min || novo > def.max) return avisar('batcal ' + novo + ' fora de ' + def.min + '–' + def.max + '.');
  document.querySelector('#p-batcal input').value = String(novo);
  $('#batcalResultado').textContent = 'batcal ' + bat + ' × ' + medido + ' / ' + lido + ' = ' + novo + '.';
  await enviarParametro('batcal');
}

function baixar(nome, txt, tipo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: tipo }));
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function simBotao(n) {
  if (!transporte || !transporte.robo) return;
  if (fluxoAtual) return avisar('Pare o teste antes de apertar o botão.');
  await transporte.robo.botao(n);
}
async function simCorrer() {
  if (!transporte || !transporte.robo) return;
  const foi = await transporte.robo.correr();
  if (foi === false) avisar('O robô não largou. Calibre antes, ou espere o comando atual.');
}
function simIr() {
  if (!transporte || !transporte.robo) return;
  if (fluxoCmd !== 'ir') return avisar('Abra Testes → Controle IR e aperte de novo.');
  const arena = estadoLido.arena ? estadoLido.arena.n : 0;
  transporte.robo.apertarControle('RC5', 7, arena | 1);
}

const ACOES = {
  async atualizar() { await lerTudo(); avisar('Lido do robô.'); },
  async salvar() {
    for (const nome of Object.keys(tEnvio)) clearTimeout(tEnvio[nome]);
    for (const nome of perfil.ordem) {
      const div = document.getElementById('p-' + nome);
      if (div && (div.classList.contains('mudou') || div.classList.contains('falhou'))) await enviarParametro(nome, true);
    }
    const r = await sessao.comando('salvar', { fim: (l) => /gravados|ERRO/.test(l), max: 3000 });
    if (r.some((l) => /parametros gravados/.test(l))) {
      for (const nome of perfil.ordem) {
        const div = document.getElementById('p-' + nome);
        if (div && div.classList.contains('ok')) marcar(nome, '');
      }
      marcarNaoSalvo(false);
      avisar('Gravado no robô.');
    } else avisar('O robô não confirmou a gravação.', 4000);
  },
  async padrao() {
    const r = await sessao.comando('padrao', {
      fim: (l, ls) => Object.keys(Leitores.pares(ls, perfil.def)).length >= perfil.ordem.length,
      max: 4000,
    });
    const pares = Leitores.pares(r, perfil.def);
    for (const nome of perfil.ordem) {
      if (pares[nome] == null) continue;
      valores[nome] = pares[nome];
      mostrarValor(nome, pares[nome]);
      marcar(nome, '');
    }
    marcarNaoSalvo(true);
    await lerEstado();
    avisar('Valores de fábrica no robô. Salvar grava.');
  },
  arena() { return gravarArena(); },
  batcal() { return calibrarBat(); },
  'perfil-guardar'() {
    const nome = (window.prompt('Nome do perfil:', $('#selPerfil').value || '') || '').trim();
    if (!nome) return;
    const p = perfis();
    p[nome] = Object.assign({}, valores);
    guardar(chavePerfis(), p);
    listarPerfis(nome);
    avisar('Perfil “' + nome + '” guardado neste aparelho.');
  },
  async 'perfil-carregar'() {
    const nome = $('#selPerfil').value;
    const pf = perfis()[nome];
    if (!pf) return avisar('Escolha um perfil.');
    let falhas = 0;
    for (const [k, v] of Object.entries(pf)) {
      if (!perfil.def[k]) continue;
      document.querySelector('#p-' + k + ' input').value = exibir(perfil.def[k], v);
      if (!(await enviarParametro(k, true))) falhas++;
    }
    await lerEstado();
    avisar(falhas ? falhas + ' parâmetro(s) não aceitos.' : 'Perfil “' + nome + '” no robô. Salvar grava.', 3500);
  },
  'perfil-apagar'() {
    const nome = $('#selPerfil').value;
    if (!nome) return;
    const p = perfis();
    delete p[nome];
    guardar(chavePerfis(), p);
    listarPerfis();
  },
  'perfil-exportar'() {
    baixar(perfil.id + '-perfis.json', JSON.stringify({ robo: perfil.id, perfis: perfis() }, null, 1), 'application/json');
  },
  'perfil-importar'() { $('#inImportar').click(); },
  sensores() {
    if (fluxoAtual && fluxoCmd === 's') { fluxoAtual.parar(); return; }
    $('#sAviso').textContent = '';
    mostrarSensoresVivo(true);
    return alternarFluxo('s', linhaSensores, () => mostrarSensoresVivo(false));
  },
  'cru-sensores'() {
    const bt = $('#btCru');
    if (fluxoAtual && fluxoCmd === 'r') { fluxoAtual.parar(); return; }
    cruMin = null;
    cruMax = null;
    bt.textContent = 'Parar';
    return alternarFluxo('r', linhaCru, () => { bt.textContent = 'Começar'; });
  },
  async res() {
    const r = await sessao.comando('res', { max: 4000 });
    const res = Leitores.resumo(r);
    mostrarResumo(res);
    if (res && !res.nenhuma && res.motivo) guardarHistorico(res);
  },
  async log() {
    avisar('Lendo o registro…');
    const r = await sessao.comando('log', { silencio: 800, max: 20000 });
    const reg = Leitores.registro(r);
    if (!reg) return avisar('O robô não mandou o registro.');
    logColunas = reg.colunas;
    logDados = reg.dados;
    logCsv = reg.csv;
    $('#btCsv').disabled = !logDados.length;
    $('#leg-marca-txt').textContent = reg.colunas.indexOf('cruz') >= 0 ? 'cruzamento' : 'faixa';
    desenharGrafico();
    if (logDados.length && !reg.completo) avisar('O registro não chegou até a linha 0.');
  },
  csv() { if (logCsv) baixar(perfil.id + '-log.csv', logCsv, 'text/csv'); },
  async parar() {
    if (fluxoAtual) { fluxoAtual.parar(); return; }
    if (sessao) await sessao.teclar();
  },
  'sim-b1'() { return simBotao(1); },
  'sim-b2'() { return simBotao(2); },
  'sim-correr'() { return simCorrer(); },
  'sim-ir'() { simIr(); },
};

async function gravarArena() {
  const v = Number($('#inArena').value);
  if (!(v >= 0 && v <= 126 && v % 2 === 0)) return avisar('Arena: número par de 0 a 126.');
  await sessao.comando('arena=' + v, { fim: (l) => /modulo de inicio|arena:/.test(l), silencio: 400, max: 3000 });
  await lerEstado();
  avisar('Arena gravada.');
}

function trocarAba(nome) {
  if (fluxoAtual) fluxoAtual.parar();
  document.querySelectorAll('.aba').forEach((s) => s.classList.toggle('ativa', s.id === 'aba-' + nome));
  document.querySelectorAll('[data-aba]').forEach((b) => b.classList.toggle('ativa', b.dataset.aba === nome));
  document.body.classList.toggle('aba-terminal', nome === 'terminal');
  if (nome === 'terminal' || termVisivel()) termDesenhar();
  if (nome === 'partida') requestAnimationFrame(desenharGrafico);
  if (perfil) guardar('aba.' + perfil.id, nome);
  const main = document.querySelector('#app main');
  if (main) main.scrollTop = 0;
}

document.addEventListener('DOMContentLoaded', () => {
  escreverDiag();
  montarEscolha();
  porFoto($('#foto-topo'));
  $('#inSenha').value = ler('senha', '1234');
  $('#inSenha').addEventListener('change', () => guardar('senha', $('#inSenha').value.trim()));
  $('#btConectar').addEventListener('click', () => reconectar());
  $('#btTrocar').addEventListener('click', () => trocarRobo());
  $('#trava').addEventListener('change', atualizarTrava);
  $('#selBarra').addEventListener('change', () => {
    barraManual = true;
    $('#nota-furos').hidden = $('#selBarra').value !== 'qre8d';
    desenharBarra($('#selBarra').value, ultimaLeitura);
  });
  $('#inImportar').addEventListener('change', async () => {
    const file = $('#inImportar').files && $('#inImportar').files[0];
    $('#inImportar').value = '';
    if (!file) return;
    try {
      const j = JSON.parse(await file.text());
      if (j.robo && j.robo !== perfil.id) return avisar('Esse arquivo é do robô “' + j.robo + '”.');
      const dados = j.perfis || {};
      const atual = perfis();
      Object.assign(atual, dados);
      guardar(chavePerfis(), atual);
      listarPerfis();
      avisar('Perfis importados.');
    } catch (e) { avisar('JSON inválido.'); }
  });
  document.querySelectorAll('[data-aba]').forEach((b) => b.addEventListener('click', () => trocarAba(b.dataset.aba)));
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-acao]');
    if (!b || b.disabled) return;
    const acao = b.dataset.acao;
    const naLista = !!b.closest('.lista-testes');
    if (!naLista && !ACOES[acao]) return;
    if (!sessao || !sessao.pronto) return avisar('Conecte ao robô primeiro.');
    try {
      if (naLista) {
        await rodarTeste(b, () => acaoTeste(acao));
        return;
      }
      const longa = ['parar', 'sensores', 'cru-sensores', 'sim-ir'].indexOf(acao) < 0;
      if (longa) b.disabled = true;
      try { await ACOES[acao](); } finally { if (longa) b.disabled = false; }
    } catch (e) { avisar(e.message || String(e), 3500); }
  });
  $('#formTerminal').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const cmd = $('#inTerminal').value.trim();
    if (!cmd) return;
    histCmd.push(cmd);
    histI = histCmd.length;
    $('#inTerminal').value = '';
    try {
      if (!sessao || !sessao.pronto) throw new Error('Conecte ao robô primeiro.');
      const baixo = cmd.replace(/\s/g, '').toLowerCase();
      if (['s', 'r', 'ir'].indexOf(baixo) >= 0) throw new Error('Esse comando não para sozinho: use Sensores ou Testes.');
      await sessao.comando(cmd, { silencio: 700, max: 15000 });
    } catch (e) { avisar(e.message); }
  });
  $('#inTerminal').addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
    if (!histCmd.length) return;
    ev.preventDefault();
    if (ev.key === 'ArrowUp') histI = Math.max(0, histI - 1);
    else histI = Math.min(histCmd.length, histI + 1);
    $('#inTerminal').value = histCmd[histI] || '';
  });
  window.addEventListener('resize', () => {
    if ($('#aba-partida') && $('#aba-partida').classList.contains('ativa')) desenharGrafico();
  });
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
});
