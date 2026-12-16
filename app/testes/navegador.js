/*
 * navegador.js - telas no Chromium, com o robo simulado.
 * file:// e http, PC e celular, os tres robos.
 * Nao gira as rodas nem liga a EDF: so confere a trava.
 *
 *   NODE_PATH=/tmp/pw/node_modules node app/testes/navegador.js
 *
 * O Playwright deste ambiente nao veio instalado no repositorio.
 * As capturas vao para CAPTURAS (padrao /opt/cursor/artifacts).
 */
'use strict';

const fs = require('fs');
const http = require('http');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const RAIZ = path.resolve(__dirname, '..');
const CAPTURAS = process.env.CAPTURAS || '/opt/cursor/artifacts';
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';

const NOMES = {
  saturn: 'RUSH - SATURN',
  dreamcast: 'RUSH - Dreamcast',
  qx: 'Perseguidor-qx',
};

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
};

function falha(msg) {
  const e = new Error(msg);
  e.falha = true;
  throw e;
}

function servidor() {
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => {
      const u = decodeURIComponent((req.url || '/').split('?')[0]);
      let rel = u === '/' ? 'index.html' : u.replace(/^\/+/, '');
      if (rel.includes('..')) { res.writeHead(400); res.end(); return; }
      const arq = path.join(RAIZ, rel);
      fs.readFile(arq, (err, buf) => {
        if (err) { res.writeHead(404); res.end('nao achei'); return; }
        res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
        res.end(buf);
      });
    });
    s.listen(0, '127.0.0.1', () => resolve(s));
  });
}

async function shot(page, nome) {
  fs.mkdirSync(CAPTURAS, { recursive: true });
  const arq = path.join(CAPTURAS, nome + '.png');
  await page.screenshot({ path: arq, fullPage: nome.indexOf('escolha') === 0 });
  console.log('captura', arq);
}

async function lerDiag(page) {
  const info = await page.evaluate(() => ({
    seguro: !!window.isSecureContext,
    serial: !!(navigator.serial && navigator.serial.requestPort),
    bluetooth: !!(navigator.bluetooth && navigator.bluetooth.requestDevice),
  }));
  const texto = await page.locator('#diag').innerText();
  const sim = (v) => (v ? 'sim' : 'não');
  const esperado = 'contexto seguro: ' + sim(info.seguro)
    + ' · serial: ' + sim(info.serial)
    + ' · bluetooth: ' + sim(info.bluetooth);
  if (texto !== esperado) falha('diag diverge\n  tela: ' + texto + '\n  pagina: ' + esperado);
  return { texto, info };
}

async function fotosProntas(page) {
  await page.waitForFunction(() => {
    const imgs = Array.from(document.querySelectorAll('.foto-robo'));
    return imgs.length === 3 && imgs.every((img) => img.complete && img.naturalWidth > 0);
  });
}

async function aba(page, nome) {
  await page.locator('[data-aba="' + nome + '"]:visible').click();
}

async function robo(page, id, opt) {
  await page.locator('[data-robo="' + id + '"][data-modo="simulado"]').click();
  await page.waitForFunction((nome) => {
    const app = document.querySelector('#app');
    const titulo = document.querySelector('#titulo');
    const inp = document.querySelector('#p-kp input');
    return app && !app.hidden && titulo && titulo.textContent === nome && inp && inp.value !== '';
  }, NOMES[id], { timeout: 20000 });
  const estado = await page.locator('#estadoTxt').innerText();
  if (estado.indexOf('simulado') < 0) falha(id + ': estado ' + estado);
  const aviso = await page.locator('#aviso-id').evaluate((el) => el.hidden || !el.textContent.trim());
  if (!aviso) falha(id + ': avisou identidade errada: ' + await page.locator('#aviso-id').innerText());

  const pc = opt.largura >= 1024;
  const lateral = await page.locator('.lateral').isVisible();
  const abas = await page.locator('.abas').isVisible();
  if (pc && !(lateral && !abas)) falha(id + ': no PC a nav lateral devia aparecer e as abas sumir');
  if (!pc && !(!lateral && abas)) falha(id + ': no celular as abas deviam aparecer e a nav lateral sumir');
  const terminalVisivel = await page.locator('#coluna-terminal').isVisible();
  if (pc && !terminalVisivel) falha(id + ': o terminal do PC nao apareceu');
  if (!pc && terminalVisivel) falha(id + ': o terminal do celular apareceu fora da aba');

  const arena = await page.locator('#cartao-arena').evaluate((el) => el.hidden);
  if (id === 'saturn' && !arena) falha('saturn mostrou arena');
  if (id !== 'saturn' && arena) falha(id + ' escondeu a arena');
  const edf = await page.locator('[data-acao="edf"]').count();
  if ((id === 'qx') !== (edf === 1)) falha(id + ': EDF count ' + edf);
  const nota = await page.locator('#nota-mux').innerText();
  if (id !== 'qx' && (nota.indexOf('4–15') < 0 || nota.indexOf('2–13') < 0)) falha(id + ': nota do mux ' + nota);
  const furos = await page.locator('#nota-furos').evaluate((el) => el.hidden);
  if (id === 'qx' && furos) falha('qx escondeu a nota dos furos');
  if (id !== 'qx' && !furos) falha(id + ' mostrou a nota da QRE-8D');
  if (id === 'qx') {
    const t = await page.locator('#nota-furos').innerText();
    if (t.indexOf('69,9') < 0 || t.indexOf('a conferir') < 0) falha('nota dos furos: ' + t);
  }
  const foto = await page.locator('#foto-topo').evaluate((img) => img.currentSrc || img.src);
  if (foto.indexOf(id + '.svg') < 0 && foto.indexOf(id + '.jpg') < 0) falha(id + ': foto do topo ' + foto);

  if (opt.capturar && opt.capturar.indexOf('ajustes') >= 0) {
    await aba(page, 'ajustes');
    await shot(page, id + '-ajustes-' + opt.tag);
  }

  await aba(page, 'testes');
  const motores = page.locator('[data-acao="motores"]');
  if (await motores.isEnabled()) falha(id + ': rodas armadas com a trava desligada');
  await page.locator('#trava').check();
  if (!(await motores.isEnabled())) falha(id + ': a trava nao liberou as rodas');
  if (id === 'qx' && !(await page.locator('[data-acao="edf"]').isEnabled())) falha('a trava nao liberou a EDF');
  if (opt.capturar && opt.capturar.indexOf('testes') >= 0) await shot(page, id + '-testes-' + opt.tag);
  await page.locator('#trava').uncheck();
  if (await motores.isEnabled()) falha(id + ': as rodas continuaram armadas');

  if (!pc) await aba(page, 'terminal');
  const linhasAntes = await page.locator('#terminal div').count();
  await page.locator('#inTerminal').fill('?');
  await page.locator('#formTerminal button[type="submit"]').click();
  await page.waitForFunction((n) => {
    const divs = Array.from(document.querySelectorAll('#terminal div'));
    return divs.length > n && divs.some((d) => d.textContent.indexOf('comandos:') === 0);
  }, linhasAntes, { timeout: 8000 });
  if (opt.capturar && opt.capturar.indexOf('terminal') >= 0) await shot(page, id + '-terminal-' + opt.tag);

  const calAntes = await page.locator('#tabela-cal').innerHTML();
  await page.locator('[data-acao="sim-b1"]').click();
  await page.waitForFunction((html) => {
    const b = document.querySelector('[data-acao="sim-b1"]');
    const tb = document.querySelector('#tabela-cal');
    return b && !b.disabled && tb && tb.innerHTML !== html && tb.querySelectorAll('tr').length > 1;
  }, calAntes, { timeout: 12000 });

  await aba(page, 'sensores');
  await page.locator('#btSensores').click();
  const vivo = await page.waitForFunction(() => {
    const aviso = (document.querySelector('#sAviso') || {}).textContent || '';
    if (/não está calibrado/.test(aviso)) return 'sem-cal';
    if (document.querySelector('#barra-svg .sensor-valor')) return 'ok';
    return null;
  }, null, { timeout: 8000 });
  if (await vivo.jsonValue() !== 'ok') falha(id + ': sensores sem valor (' + await page.locator('#sAviso').innerText() + ')');
  if (opt.capturar && opt.capturar.indexOf('sensores') >= 0) await shot(page, id + '-sensores-' + opt.tag);
  await page.locator('#btSensores').click();
  await page.waitForFunction(() => document.querySelector('#btSensores').textContent === 'Começar', null, { timeout: 8000 });

  if (opt.ir) {
    await aba(page, 'testes');
    await page.locator('[data-acao="ir"]').click();
    await page.waitForFunction(() => /aperte os botoes/.test(document.querySelector('#saidaTeste').textContent), null, { timeout: 8000 });
    await page.locator('[data-acao="sim-ir"]').click();
    await page.waitForFunction(() => /PARTIDA/.test(document.querySelector('#saidaTeste').textContent), null, { timeout: 5000 });
    await page.locator('#btParar').click();
    await page.waitForFunction(() => document.querySelector('#btParar').hidden, null, { timeout: 8000 });
  }

  await page.locator('#btTrocar').click();
  await page.waitForSelector('[data-robo="saturn"][data-modo="simulado"]');
  console.log('ok', opt.tag, id);
}

async function cenario(browser, opt) {
  const ctx = await browser.newContext({ viewport: { width: opt.largura, height: opt.altura } });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(String(e)));
  await page.goto(opt.url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-robo="qx"][data-modo="simulado"]');
  const n = await page.locator('[data-modo="simulado"]').count();
  if (n !== 3) falha(opt.tag + ': ' + n + ' botoes simulados');
  const diag = await lerDiag(page);
  console.log(opt.tag, diag.texto);
  await fotosProntas(page);
  if (opt.escolha) await shot(page, 'escolha-' + opt.tag);
  for (const id of ['saturn', 'dreamcast', 'qx']) {
    await robo(page, id, {
      tag: opt.tag,
      largura: opt.largura,
      capturar: (opt.capturar && opt.capturar[id]) || [],
      ir: !!opt.ir && (id === 'dreamcast' || id === 'qx'),
    });
  }
  if (erros.length) falha(opt.tag + ' pageerror: ' + erros.join(' | '));
  await ctx.close();
}

async function main() {
  const httpd = await servidor();
  const porta = httpd.address().port;
  const httpUrl = 'http://127.0.0.1:' + porta + '/';
  const fileUrl = pathToFileURL(path.join(RAIZ, 'index.html')).href;
  const browser = await chromium.launch({
    executablePath: CHROME,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    await cenario(browser, {
      tag: 'http-pc', url: httpUrl, largura: 1280, altura: 800, escolha: true, ir: true,
      capturar: {
        saturn: ['ajustes', 'terminal'],
        dreamcast: ['ajustes'],
        qx: ['sensores'],
      },
    });
    await cenario(browser, {
      tag: 'http-cel', url: httpUrl, largura: 390, altura: 844, escolha: true,
      capturar: { qx: ['testes'] },
    });
    await cenario(browser, {
      tag: 'file-pc', url: fileUrl, largura: 1280, altura: 800, escolha: true, ir: true,
    });
    await cenario(browser, {
      tag: 'file-cel', url: fileUrl, largura: 390, altura: 844,
    });
    console.log('navegador: tudo certo');
  } finally {
    await browser.close();
    httpd.close();
  }
}

main().catch((e) => {
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
});
