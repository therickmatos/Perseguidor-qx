/*
 * conferir_simulado.js - o robo simulado (js/simulado.js) responde igual ao
 * firmware? Compara com as respostas gravadas do console.cpp de cada robo
 * (fixtures/*.json, feitas por firmware/capturar.sh).
 *
 * Uso: node app/testes/conferir_simulado.js   (sai com 1 se algo diferir)
 *
 * So entram as cenas que se alcancam com comandos, ate a primeira que o
 * programa de captura preparou por fora do console. Ficam de fora os fluxos
 * com dados vivos (leitura crua, IR) e estados que o simulado nao tem
 * (celular conectado, leitura lenta, canal parado, tecla no meio da EDF).
 * "ajuda sem calibracao" do qx tambem: na captura o temCal foi zerado por fora.
 * Licenca AGPL-3.0.
 */
'use strict';
const path = require('path');
const app = path.join(__dirname, '..');
const P = require(path.join(app, 'js/perfis.js'));
const S = require(path.join(app, 'js/simulado.js'));
const norm = (t) => t.replace(/\r/g, '');
const FORA = /celular|lenta|C5|tecla|^controle IR|leitura crua|^ajuda sem calibracao$/;

(async () => {
  let falhas = 0;
  for (const id of ['saturn', 'dreamcast', 'qx']) {
    const f = require(path.join(__dirname, 'fixtures', id + '.json'));
    let t = 0;   // relogio de mentira: as pausas passam na hora
    const robo = new S.RoboSimulado(P[id], { dormir: (ms) => { t += ms; return Promise.resolve(); }, agora: () => t });
    let saida = '';
    robo.aoEnviar = (x) => { saida += x; };
    let ok = 0;
    for (const c of f.cenas) {
      if (!c.enviado) break;
      if (FORA.test(c.nome)) continue;
      saida = '';
      robo.receber(c.enviado);
      for (let k = 0; k < 5000 && (robo.ocupado || robo.entrada); k++) await new Promise((r) => setImmediate(r));
      if (norm(saida) === norm(c.recebido)) { ok++; continue; }
      falhas++;
      console.log(`${id} / ${c.nome}\n  esperado: ${JSON.stringify(norm(c.recebido))}\n  veio:     ${JSON.stringify(norm(saida))}`);
    }
    console.log(`${id}: ${ok} respostas iguais as do firmware (${f.versao})`);
  }
  if (falhas) { console.log(`${falhas} diferente(s)`); process.exit(1); }
  console.log('tudo certo');
})();
