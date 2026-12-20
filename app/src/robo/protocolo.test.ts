import { describe, expect, it } from "vitest";
import {
  ESTADO_VAZIO,
  type EstadoRobo,
  RUN_KEYS,
  interpretarLinha,
  lerLinhaCalibracao,
  lerLinhaCrua,
  lerLinhaSensores,
  lerPares,
  lerRegistro,
  lerResumo,
  valorParaEnviar,
} from "./protocolo";

// Linhas copiadas do formato dos console.cpp (printf/print dos firmwares).

describe("parâmetros", () => {
  it("lê uma linha do p (5 por linha, separados por tab)", () => {
    expect(lerPares("kp=0.073\tkd=0.489\tfd=50\tvel=60\treta=0")).toEqual({
      kp: 0.073,
      kd: 0.489,
      fd: 50,
      vel: 60,
      reta: 0,
    });
    expect(lerPares("necpara=70\tbipe=40")).toEqual({ necpara: 70, bipe: 40 });
  });

  it("lê o eco do nome=valor e ignora o resto", () => {
    expect(lerPares("kp=0.050")).toEqual({ kp: 0.05 });
    expect(lerPares("nome desconhecido ou valor fora da faixa ('p' lista)")).toEqual({});
    expect(lerPares("nivel 0: curva 60 reta 60 EDF 100 (1392 us)")).toEqual({});
  });

  it("formata o valor como o firmware aceita", () => {
    expect(valorParaEnviar(0.0733, 3)).toBe("0.073");
    expect(valorParaEnviar(0.05, 3)).toBe("0.05");
    expect(valorParaEnviar(60.4, 0)).toBe("60");
  });
});

describe("estado (?)", () => {
  const linhas = [
    "Perseguidor-qx 0.1.0 - baseado no EVA-RT (c) EXOTIC TEAM MX, AGPL-3.0",
    "calibracao: gravada (botao 2 para usar) | linha BRANCA em fundo preto",
    "nivel 2: curva 80 reta 80 EDF 100 (1392 us)",
    "modulo de inicio: arena 0 (padrao, nunca programada) -> partida = end 7 cmd 1, parada = end 7 cmd 0",
    "controle NEC ligado: end 0, partida cmd 69, parada cmd 70",
    'bluetooth: "Perseguidor-qx", conectado',
  ];
  const ler = (ls: string[]) =>
    ls.reduce<EstadoRobo>((e, l) => interpretarLinha(e, l) ?? e, ESTADO_VAZIO);

  it("qx", () => {
    const e = ler(linhas);
    expect(e.firmware).toBe("Perseguidor-qx");
    expect(e.versao).toBe("0.1.0");
    expect(e.calibracao).toBe("gravada");
    expect(e.corLinha).toBe("BRANCA");
    expect([e.nivel, e.curva, e.reta, e.vent]).toEqual([2, 80, 80, 100]);
    expect(e.arena).toBe(0);
    expect(e.arenaGravada).toBe(false);
  });

  it("Dreamcast, com bateria baixa", () => {
    const e = ler([
      "perseguidor 0.1.0 - baseado no EVA-RT (c) EXOTIC TEAM MX, AGPL-3.0",
      "calibracao: falta",
      "nivel 0: curva 40 reta 50 ventoinha 180",
      "modulo de inicio: arena 12 -> partida = end 7 cmd 13, parada = end 7 cmd 12",
      "bateria 6900 mV, fator do PWM 1.10  ** BAIXA **",
    ]);
    expect(e.firmware).toBe("perseguidor");
    expect(e.calibracao).toBe("falta");
    expect(e.vent).toBe(180);
    expect(e.arena).toBe(12);
    expect(e.arenaGravada).toBe(true);
    expect(e.bateriaMv).toBe(6900);
    expect(e.fatorPwm).toBe(1.1);
    expect(e.bateriaBaixa).toBe(true);
  });

  it("telas que o robô anuncia sozinho", () => {
    let e = ler(["calibracao: falta", "calibracao aceita e gravada"]);
    expect(e.calibracao).toBe("ok");
    e = ler(["pronto: controle = partida | botao 1 = largar em 1 s (teste) | botao 2 = sobe o nivel"]);
    expect(e.fase).toBe("pronto");
    e = ler(["fim: nenhuma partida"]);
    expect(e.fase).toBe(null);
  });
});

describe("calibração", () => {
  it("qx (com canal e delta)", () => {
    expect(lerLinhaCalibracao("S3\tC4\t412\t3870\t3458")).toMatchObject({
      sensor: "S3",
      canal: "C4",
      min: 412,
      max: 3870,
      delta: 3458,
      semContraste: false,
    });
    expect(lerLinhaCalibracao("S0\tC0\t412\t500\t88\t<-- SEM CONTRASTE")?.semContraste).toBe(true);
  });
  it("ATmega (min e max)", () => {
    expect(lerLinhaCalibracao("S11\t40\t920")).toMatchObject({ canal: null, min: 40, max: 920, delta: 880 });
  });
});

describe("leitura ao vivo", () => {
  it("s do qx (8 sensores)", () => {
    const r = lerLinhaSensores("0\t0\t179\t255\t74\t0\t0\t0\terro -707\tL-", 8);
    expect(r).toMatchObject({ error: -707, seen: true, cross: false });
    expect(r?.values).toEqual([0, 0, 179, 255, 74, 0, 0, 0]);
  });
  it("s do Saturn (12 sensores e marcas)", () => {
    const v = Array(12).fill(0).join("\t");
    expect(lerLinhaSensores(`${v}\terro 5500\t-XE-`, 12)).toMatchObject({
      seen: false,
      cross: true,
      markLeft: true,
      markRight: false,
    });
  });
  it("recusa a linha com outro número de sensores", () => {
    expect(lerLinhaSensores("0\t0\terro 0\tL-", 8)).toBeNull();
    expect(lerLinhaSensores("calibre antes", 8)).toBeNull();
  });
  it("r do qx, do Dreamcast e do Saturn", () => {
    const c = Array.from({ length: 16 }, (_, i) => 100 + i).join("\t");
    expect(lerLinhaCrua(`${c}\t| 1`)).toMatchObject({ extras: [1], bateriaMv: null });
    expect(lerLinhaCrua(`${c}\t| 1\t| 7849`)).toMatchObject({ extras: [1], bateriaMv: 7849 });
    expect(lerLinhaCrua(`${c}\t| 31\t29\t| 7849`)?.extras).toEqual([31, 29]);
    expect(lerLinhaCrua("C0..C15 (12 bits) | IR (1 = sem portadora)")).toBeNull();
  });
});

describe("resumo da partida", () => {
  it("qx", () => {
    const r = lerResumo([
      "fim: COMANDO DE PARADA | andou 12.345 s | linhas de partida 4 (~2 voltas)",
      "curva 60 reta 60 EDF 100 | em reta 0 % do tempo",
      "erro max 3500 | sem linha 12 ms",
      "ciclo max 214 us (periodo 2000), atrasados 0",
    ]);
    expect(r?.endReason).toBe("comando de parada");
    expect(r?.durationSeconds).toBe(12.345);
    const v = (k: string) => r?.summary.find((s) => s.name === k)?.value;
    expect(v(RUN_KEYS.starts)).toBe("4");
    expect(v(RUN_KEYS.laps)).toBe("~2 voltas");
    expect(v(RUN_KEYS.fan)).toBe("100");
    expect(v(RUN_KEYS.maxCycle)).toBe("214 µs");
    expect(v(RUN_KEYS.late)).toBe("0");
  });
  it("Saturn (volta, marcas e bateria)", () => {
    const r = lerResumo([
      "fim: CHEGADA | volta 8.120 s | total 8.530 s",
      "curva 40 reta 50 ventoinha 180 | em reta 34 % do tempo",
      "marcas esq 2 dir 2 cruzamentos 1 | erro max 1120 | sem linha 0 ms",
      "ciclo max 702 us, atrasados 0",
      "bateria 7849 mV, fator do PWM 0.96",
    ]);
    expect(r?.endReason).toBe("chegada");
    expect(r?.durationSeconds).toBe(8.53);
    const v = (k: string) => r?.summary.find((s) => s.name === k)?.value;
    expect(v(RUN_KEYS.lap)).toBe("8,120 s");
    expect(v(RUN_KEYS.marks)).toBe("2 / 2 · 1");
    expect(v(RUN_KEYS.battery)).toBe("7849 mV");
    expect(v(RUN_KEYS.factor)).toBe("0,96");
  });
  it("sem partida", () => {
    expect(lerResumo(["fim: nenhuma partida"])).toBeNull();
    expect(lerResumo(["fim: nenhuma tentativa"])).toBeNull();
  });
});

describe("registro (log)", () => {
  it("lê o CSV até a amostra 0", () => {
    const r = lerRegistro(["ms,erro,esq,dir,vista,faixa,reta", "-40,100,120,118,1,0,0", "-20,-50,110,130,1,0,0", "0,0,120,120,1,1,0"]);
    expect(r?.colunas).toEqual(["ms", "erro", "esq", "dir", "vista", "faixa", "reta"]);
    expect(r?.linhas).toHaveLength(3);
    expect(r?.linhas[2]).toEqual([0, 0, 120, 120, 1, 1, 0]);
    expect(r?.csv.split("\n")[0]).toBe("ms,erro,esq,dir,vista,faixa,reta");
  });
  it("registro vazio (robô sem partida)", () => {
    expect(lerRegistro(["ms,erro,esq,dir,vista,faixa,reta"])?.linhas).toEqual([]);
  });
});
