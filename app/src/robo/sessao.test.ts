import { ROBOTS } from "@/lib/robots";
import type { RobotId } from "@/types";
import { describe, expect, it } from "vitest";
import type { ResumoLido } from "./protocolo";
import { Sessao, esperar } from "./sessao";
import type { MemoriaSimulada } from "./simulador";
import { TransporteSimulado } from "./transporte";

function memoria(): MemoriaSimulada {
  let d: ReturnType<MemoriaSimulada["ler"]> = null;
  return {
    ler: () => d,
    gravar: (x) => {
      d = { params: x.params, arena: x.arena ?? undefined, cal: x.cal };
    },
  };
}

async function abrir(id: RobotId) {
  const robot = ROBOTS[id];
  const t = new TransporteSimulado(robot, memoria());
  const s = new Sessao(robot, "sim");
  const resumos: ResumoLido[] = [];
  s.aoResumo = (r) => resumos.push(r);
  await s.conectar(Promise.resolve(t));
  return { s, t, robot, resumos };
}

describe.each(["qx", "dreamcast", "saturn"] as RobotId[])("sessão com o %s simulado", (id) => {
  it("conecta, lê o estado e todos os parâmetros", async () => {
    const { s, robot } = await abrir(id);
    const r = s.ler();
    expect(r.fase).toBe("pronto");
    expect(r.robo.firmware).toBe(robot.firmware);
    expect(r.robo.calibracao).toBe("falta");
    expect(Object.keys(r.params ?? {})).toEqual(robot.table);
    // o firmware imprime 3 casas: kd 0.4885 chega como 0.488
    const impresso = Object.fromEntries(
      Object.entries(robot.defaults).map(([n, v]) => [n, Number(v.toFixed(3))]),
    );
    expect(r.params).toEqual(impresso);
    expect(r.gravados).toEqual(impresso);
    await s.fechar();
  });

  it("muda, recusa fora da faixa e grava", async () => {
    const { s } = await abrir(id);
    expect(await s.definir("vel", "70")).toBe(70);
    expect(s.ler().params?.vel).toBe(70);
    expect(s.ler().gravados?.vel).not.toBe(70);
    await expect(s.definir("vel", "999")).rejects.toThrow(/fora da faixa/);
    expect(await s.definir("kp", "0.05")).toBe(0.05);
    await s.salvar();
    expect(s.ler().gravados?.vel).toBe(70);
    await s.padrao();
    expect(s.ler().params?.vel).not.toBe(70);
    await s.fechar();
  });

  it("calibra, lê a barra ao vivo e para", async () => {
    const { s, t, robot } = await abrir(id);
    t.sim.botao1();
    await esperar(1700);
    expect(s.ler().robo.calibracao).toBe("ok");
    expect(s.ler().robo.fase).toBe("pronto");
    expect(s.ler().calibracao?.linhas).toHaveLength(robot.sensorCount);
    const linhas: string[] = [];
    const f = s.fluxo("s", (l) => linhas.push(l), { calado: true });
    await esperar(600);
    f.parar();
    await f.fim;
    expect(linhas.length).toBeGreaterThan(2);
    expect(linhas[0]).toMatch(/erro -?\d+\t[L-][X-]/);
    // depois de parar, o console volta a atender
    expect(await s.definir("nivel", "0")).toBe(0);
    await s.fechar();
  }, 10_000);

  it("guarda o resumo que o robô escreve ao terminar a partida", async () => {
    const { s, t, resumos } = await abrir(id);
    expect(await s.lerResumo()).toBeNull();
    t.sim.botao1();
    await esperar(1700);
    t.sim.irPartida();
    if (id === "saturn") t.sim.botao1(); // Saturn não tem IR: botão 1 larga
    await esperar(5500);
    expect(resumos).toHaveLength(1);
    expect(resumos[0].durationSeconds).toBeGreaterThan(2);
    const log = await s.lerRegistro();
    expect(log[0]).toMatch(/^ms,erro,esq,dir/);
    expect(log[log.length - 1]).toMatch(/^0,/);
    expect(log).toHaveLength(121);
    await s.fechar();
  }, 15_000);
});

describe("testes só do qx", () => {
  it("EDF: o PARAR no primeiro segundo também desliga", async () => {
    const { s } = await abrir("qx");
    const linhas: string[] = [];
    const f = s.fluxo("edf", (l) => linhas.push(l), {
      fim: (l) => /^EDF desligada/.test(l),
      insistir: true,
    });
    await esperar(200);
    f.parar();
    await f.fim;
    expect(linhas[linhas.length - 1]).toBe("EDF desligada");
    await s.fechar();
  }, 10_000);

  it("arena: só número par", async () => {
    const { s } = await abrir("qx");
    await expect(s.gravarArena(13)).rejects.toThrow(/numero par/);
    await s.gravarArena(12);
    expect(s.ler().robo.arena).toBe(12);
    expect(s.ler().robo.arenaGravada).toBe(true);
    await s.fechar();
  });
});
