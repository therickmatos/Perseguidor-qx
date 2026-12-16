/*
 * leitores.js - le as respostas de texto dos consoles (sem DOM: roda no Node).
 *
 * Cada funcao recebe as linhas ja separadas (sem \r) e devolve um objeto.
 * Os formatos sao os do console.cpp de cada firmware e foram conferidos
 * contra as respostas reais, gravadas com o firmware compilado no PC
 * (testes/fixtures/*.json).
 *
 * Licenca AGPL-3.0, como os firmwares.
 */
'use strict';

var Leitores = (function () {
  const num = (s) => Number(s);

  // Texto cru -> linhas (aceita \r\n e \n; o console mistura os dois)
  function linhas(texto) {
    const ls = String(texto).split('\n').map((l) => l.replace(/\r$/, ''));
    if (ls.length && ls[ls.length - 1] === '') ls.pop();
    return ls;
  }

  // "nome=valor" de qualquer linha ('p' lista 5 por linha, com tab)
  function pares(ls, validos) {
    const r = {};
    for (const l of ls) {
      for (const m of l.matchAll(/([a-z]+)=(-?\d+(?:\.\d+)?)/g)) {
        if (!validos || validos[m[1]]) r[m[1]] = parseFloat(m[2]);
      }
    }
    return r;
  }

  const MOTIVOS = {
    'CHEGADA': 'chegada',
    'COMANDO DE PARADA': 'parada pelo controle',
    'PERDEU A LINHA': 'perdeu a linha',
    'BOTAO': 'parada pelo botão',
    'TEMPO MAXIMO': 'tempo máximo',
  };

  function bateria(l) {
    const m = l.match(/^bateria (\d+) mV, fator do PWM ([\d.]+)(\s+\*\* BAIXA \*\*)?/);
    return m ? { mv: num(m[1]), fator: num(m[2]), baixa: !!m[3] } : null;
  }

  // Resposta do '?' (e partes dela que chegam sozinhas: nivel, arena)
  function estado(ls) {
    const e = {};
    for (const l of ls) {
      let m;
      if ((m = l.match(/^(\S+) (\d+\.\d+\.\d+) - baseado no EVA-RT/))) {
        e.fw = m[1];
        e.versao = m[2];
      } else if ((m = l.match(/^calibracao: (ok|falta|gravada)[^|]*(?:\| linha (BRANCA|PRETA))?/))) {
        e.calibracao = m[1];
        if (m[2]) e.linha = m[2] === 'BRANCA' ? 'branca' : 'preta';
      } else if ((m = nivel(l))) {
        e.nivel = m;
      } else if ((m = arena(l))) {
        e.arena = m;
        if (!('nec' in e)) e.nec = null;   // a linha do NEC so vem se estiver ligado
      } else if ((m = l.match(/^controle NEC ligado: end (\d+), partida cmd (\d+), parada cmd (\d+)/))) {
        e.nec = { end: num(m[1]), partida: num(m[2]), parada: num(m[3]) };
      } else if ((m = bateria(l))) {
        e.bateria = m;
      } else if ((m = l.match(/^leitura da barra: (\d+) us \(max (\d+)\) com (\d+) amostras, (\d+) us, descarte (sim|nao); ciclo de (\d+) us/))) {
        e.leitura = {
          us: num(m[1]), max: num(m[2]), amostras: num(m[3]), acomodacao: num(m[4]),
          descarte: m[5] === 'sim', ciclo: num(m[6]), lenta: num(m[2]) * 10 > num(m[6]) * 7,
        };
      } else if (/^\*\* LEITURA LENTA/.test(l)) {
        if (e.leitura) e.leitura.lenta = true;
      } else if ((m = l.match(/^bluetooth: "([^"]*)", (.*)$/))) {
        e.bluetooth = { nome: m[1], estado: m[2] };
      } else if ((m = l.match(/^comandos: (.*)$/))) {
        e.comandos = m[1].trim().split(/\s+/);
      }
    }
    return e;
  }

  function nivel(l) {
    const m = l.match(/^nivel (\d+): curva (\d+) reta (\d+) (ventoinha|EDF) (\d+)(?: \((\d+) us\))?/);
    if (!m) return null;
    const r = { n: num(m[1]), curva: num(m[2]), reta: num(m[3]), vent: num(m[5]) };
    if (m[6]) r.us = num(m[6]);
    return r;
  }

  function arena(l) {
    const m = l.match(/^modulo de inicio: arena (\d+)( \(padrao, nunca programada\))? -> partida = end (\d+) cmd (\d+), parada = end (\d+) cmd (\d+)/);
    if (!m) return null;
    return {
      n: num(m[1]), padrao: !!m[2],
      partida: { end: num(m[3]), cmd: num(m[4]) }, parada: { end: num(m[5]), cmd: num(m[6]) },
    };
  }

  // Uma linha do 's': N valores (0..255), erro, L/X (e E/D no seguidor)
  function sensores(l) {
    const m = l.match(/^((?:\d+\t)+)erro (-?\d+)\t([L-])([X-])([E-])?([D-])?\s*$/);
    if (!m) return null;
    return {
      valores: m[1].trim().split('\t').map(num),
      erro: num(m[2]),
      vista: m[3] === 'L',
      cruz: m[4] === 'X',
      marcaE: m[5] === 'E',
      marcaD: m[6] === 'D',
      marcas: m[5] !== undefined,
    };
  }

  // Uma linha do 'r': 16 canais | extras | depois
  function cru(l) {
    if (!/^\d+\t/.test(l) || l.indexOf('|') < 0) return null;
    const partes = l.split('|').map((p) => p.trim().split(/\s+/).filter(Boolean).map(num));
    if (partes[0].length !== 16 || partes.some((p) => p.some(isNaN))) return null;
    return { canais: partes[0], extras: partes[1] || [], depois: partes[2] || [] };
  }

  // Resumo do 'res' (ou o que o robo manda sozinho ao parar)
  function resumo(ls) {
    const r = { vazio: true };
    for (const l of ls) {
      let m;
      if (/^fim: nenhuma (tentativa|partida)/.test(l)) {
        r.vazio = true;
        r.nenhuma = true;
      } else if ((m = l.match(/^fim: (.+?) \| volta ([\d.]+) s \| total ([\d.]+) s/))) {
        Object.assign(r, { vazio: false, motivo: m[1], texto: MOTIVOS[m[1]] || m[1].toLowerCase(), voltaS: num(m[2]), totalS: num(m[3]) });
      } else if ((m = l.match(/^fim: (.+?) \| andou ([\d.]+) s \| linhas de partida (\d+) \(~(\d+) voltas\)/))) {
        Object.assign(r, {
          vazio: false, motivo: m[1], texto: MOTIVOS[m[1]] || m[1].toLowerCase(),
          totalS: num(m[2]), linhasPartida: num(m[3]), voltas: num(m[4]),
        });
      } else if ((m = l.match(/^curva (\d+) reta (\d+) (ventoinha|EDF) (\d+) \| em reta (\d+) % do tempo/))) {
        Object.assign(r, { curva: num(m[1]), reta: num(m[2]), vent: num(m[4]), emRetaPct: num(m[5]) });
      } else if ((m = l.match(/^marcas esq (\d+) dir (\d+) cruzamentos (\d+) \| erro max (\d+) \| sem linha (\d+) ms/))) {
        Object.assign(r, { marcasE: num(m[1]), marcasD: num(m[2]), cruzamentos: num(m[3]), erroMax: num(m[4]), semLinhaMs: num(m[5]) });
      } else if ((m = l.match(/^erro max (\d+) \| sem linha (\d+) ms/))) {
        Object.assign(r, { erroMax: num(m[1]), semLinhaMs: num(m[2]) });
      } else if ((m = l.match(/^ciclo max (\d+) us(?: \(periodo (\d+)\))?, atrasados (\d+)/))) {
        r.cicloMaxUs = num(m[1]);
        if (m[2]) r.periodoUs = num(m[2]);
        r.atrasados = num(m[3]);
      } else if ((m = bateria(l))) {
        r.bateria = m;
      }
    }
    return r;
  }

  // Registro ('log'): cabecalho "ms,..." e uma linha por amostra (a ultima tem ms = 0)
  function registro(ls) {
    const i = ls.findIndex((l) => /^ms,erro,/.test(l));
    if (i < 0) return null;
    const colunas = ls[i].split(',');
    const dados = [];
    for (const l of ls.slice(i + 1)) {
      if (!/^-?\d+,/.test(l)) continue;
      const a = l.split(',').map(num);
      if (a.length === colunas.length && a.every((x) => !isNaN(x))) dados.push(a);
    }
    const csv = [colunas.join(',')].concat(dados.map((a) => a.join(','))).join('\n') + '\n';
    return { colunas, dados, csv, completo: dados.length > 0 && dados[dados.length - 1][0] === 0 };
  }

  // Tabela da calibracao (o robo manda depois do botao 1)
  //   ATmega: "canal\tmin\tmax" e "S3\t120\t150\t<-- SEM CONTRASTE"
  //   qx:     "sensor\tcanal\tmin\tmax\tdelta" e "S0\tC0\t600\t3900\t3300"
  function calibracao(ls) {
    const r = [];
    for (const l of ls) {
      let m;
      if ((m = l.match(/^(S\d+)\tC(\d+)\t(\d+)\t(\d+)\t(-?\d+)(.*)$/))) {
        r.push({ nome: m[1], canal: num(m[2]), min: num(m[3]), max: num(m[4]), delta: num(m[5]),
          semContraste: /SEM CONTRASTE/.test(m[6]), saturado: /SATURADO/.test(m[6]) });
      } else if ((m = l.match(/^(S\d+|marca [ED])\t(\d+)\t(\d+)(.*)$/))) {
        r.push({ nome: m[1], min: num(m[2]), max: num(m[3]), delta: num(m[3]) - num(m[2]),
          semContraste: /SEM CONTRASTE/.test(m[4]), saturado: false });
      }
    }
    return r;
  }

  // Conferencia dos canais do mux ('m' do qx)
  function mapa(ls) {
    const r = {};
    for (const l of ls) {
      let m;
      if ((m = l.match(/^canais ativos:(.*)$/))) r.ativos = (m[1].match(/C(\d+)/g) || []).map((c) => num(c.slice(1)));
      else if ((m = l.match(/^mapa \(barra\.h\):(.*)$/))) r.mapa = (m[1].match(/C(\d+)/g) || []).map((c) => num(c.slice(1)));
      else if (/^OK: /.test(l)) r.confere = true;
      else if (/^NAO CONFERE/.test(l)) r.confere = false;
    }
    return r;
  }

  // Um quadro do 'ir': "RC5 end 7 cmd 13 T 0  = PARTIDA"
  function quadroIR(l) {
    const m = l.match(/^(RC5|NEC) end (\d+) cmd (\d+) T (\d)\s+(?:= (PARTIDA|PARADA|PROGRAMAR)|\((.*)\))/);
    if (!m) return null;
    return { protocolo: m[1], end: num(m[2]), cmd: num(m[3]), t: num(m[4]),
      significado: m[5] ? m[5].toLowerCase() : 'outro', nota: m[6] || '' };
  }

  // Linhas que o robo manda sozinho (fora de um comando)
  function espontanea(l) {
    let m;
    if (/^fim: /.test(l)) return { tipo: 'fim' };
    if ((m = nivel(l))) return { tipo: 'nivel', nivel: m };
    if ((m = arena(l))) return { tipo: 'arena', arena: m };
    if (/^(canal\tmin\tmax|sensor\tcanal\tmin\tmax)/.test(l)) return { tipo: 'calibracao' };
    if (/^calibrando:/.test(l)) return { tipo: 'calibrando' };
    if (/^calibracao (aceita|gravada (carregada|em uso))/.test(l)) return { tipo: 'calibrado', texto: l };
    if (/^REJEITADA/.test(l)) return { tipo: 'rejeitada', texto: l };
    if (/^nao ha calibracao gravada/.test(l)) return { tipo: 'semCalibracao', texto: l };
    if ((m = l.match(/^BATERIA BAIXA: (\d+) mV/))) return { tipo: 'bateriaBaixa', mv: num(m[1]) };
    if ((m = l.match(/^largada automatica: linha vista por (\d+) ms = sai/))) return { tipo: 'largadaAuto', ms: num(m[1]), texto: l };
    if (/^largada automatica armada/.test(l)) return { tipo: 'largadaArmada' };
    if (/^pronto: /.test(l)) return { tipo: 'pronto', texto: l };
    if (/^botao 1 = calibrar/.test(l)) return { tipo: 'espera', texto: l };
    if (/^MODO TESTE/.test(l)) return { tipo: 'modoTeste', texto: l };
    if (/^partida ignorada: calibre antes/.test(l)) return { tipo: 'partidaIgnorada' };
    if ((m = l.match(/^IR (RC5|NEC):? endereco (\d+) comando (\d+) \(nao e para este robo\)/))) {
      return { tipo: 'irOutro', protocolo: m[1], end: num(m[2]), cmd: num(m[3]) };
    }
    if (/^SEM_CALIBRACAO/.test(l)) return { tipo: 'semCalibracaoModo' };
    if (/^\S+ \d+\.\d+\.\d+ - baseado no EVA-RT/.test(l)) return { tipo: 'banner' };
    return null;
  }

  return { linhas, pares, estado, nivel, arena, bateria, sensores, cru, resumo, registro, calibracao, mapa, quadroIR, espontanea, MOTIVOS };
})();

if (typeof module !== 'undefined') module.exports = Leitores;
