import { IconLock, IconWarning } from "@/components/shared/Icons";
import { useToast } from "@/components/shared/Toast";
import { Card, CardTitle } from "@/components/shared/primitives";
import { useConexao } from "@/hooks/useConexao";
import { cn } from "@/lib/utils";
import type { Fluxo } from "@/robo/sessao";
import type { RobotProfile, RobotTest } from "@/types";
import { useEffect, useRef, useState } from "react";
import { StopBar } from "./StopBar";

/** Descrições do Perseguidor-qx (mais curtas que as do firmware). */
const QX_SUBS: Record<string, string> = {
  motores: "esq. e dir., frente e ré: PWM 120, 0,5 s cada",
  edf: "15 s no nível atual (SW2 ligada)",
};

function testDescription(robot: RobotProfile, test: RobotTest): string {
  return (robot.id === "qx" ? QX_SUBS[test.id] : undefined) ?? test.sub;
}

interface Running {
  id: string;
  /** Texto ao lado do PARAR. */
  text: string;
  /** null: o firmware não lê a entrada até terminar (motores, m). */
  stop: (() => void) | null;
}

/** O que o PARAR não consegue parar, e quanto falta. */
const SEM_PARADA: Record<string, string> = {
  motores:
    "O teste das rodas não lê o console nem os botões até terminar (cerca de 7 s). Segure o robô.",
  m: "A conferência dos canais dura 8 s e não para antes.",
};

export function TestesPanel({ robot }: { robot: RobotProfile }) {
  const toast = useToast();
  const { sessao } = useConexao();
  const [lock, setLock] = useState(false);
  const [running, setRunning] = useState<Running | null>(null);
  const [outputId, setOutputId] = useState<string | null>(null);
  const [lines, setLines] = useState<string[]>([]);
  const fluxo = useRef<Fluxo | null>(null);

  // Sair da aba para o que estiver rodando (EDF, IR, leitura crua).
  useEffect(() => () => fluxo.current?.parar(), []);

  const edf = robot.features.edf;
  const lockText = lock
    ? edf
      ? "Ligada: Rodas e EDF podem girar."
      : "Ligada: Rodas podem girar."
    : edf
      ? "Desligada: Rodas e EDF ficam travados."
      : "Desligada: Rodas ficam travadas.";

  const add = (line: string) => setLines((prev) => [...prev, line].slice(-200));

  const press = async (test: RobotTest) => {
    if (test.danger && !lock) return toast("Ligue a trava de segurança.");
    if (running) return toast("Pare o teste em andamento antes.");
    if (!sessao) return toast("Conecte ao robô primeiro.");
    setOutputId(test.id);
    setLines([]);
    const fim = () => {
      fluxo.current = null;
      setRunning(null);
    };
    const falhou = (e: Error) => {
      add(`(${e.message})`);
      fim();
    };

    switch (test.id) {
      case "motores": {
        setRunning({ id: test.id, text: "rodas girando · termina sozinho", stop: null });
        // sem linha de fim: termina ~1,9 s depois da última roda (silêncio)
        sessao
          .comando("motores", {
            aoLinha: add,
            silencio: robot.id === "qx" ? 2400 : 1900,
            max: 15000,
          })
          .then((r) => {
            if (r.length === 0) add("(o robô não respondeu)");
            else add("rodas paradas");
          }, falhou)
          .finally(fim);
        return;
      }
      case "m": {
        setRunning({ id: test.id, text: "lendo por 8 s", stop: null });
        sessao
          .comando("m", {
            aoLinha: add,
            fim: (l) => /^(OK|NAO CONFERE)/.test(l),
            silencio: 0,
            max: 12000,
          })
          .catch(falhou)
          .finally(fim);
        return;
      }
      case "cor": {
        sessao.comando("cor", { aoLinha: add, max: 2000 }).catch(falhou);
        return;
      }
      default: {
        const isEdf = test.id === "edf";
        const f = sessao.fluxo(test.cmd, add, {
          fim: isEdf ? (l) => /^EDF desligada/.test(l) : undefined,
          insistir: isEdf,
        });
        fluxo.current = f;
        setRunning({
          id: test.id,
          text: isEdf ? "EDF ligada, 15 s" : test.id === "ir" ? "esperando quadros" : "lendo",
          stop: () => f.parar(),
        });
        f.fim
          .then(() => {
            if (!isEdf) add("parado");
          }, falhou)
          .finally(fim);
      }
    }
  };

  const stop = () => {
    if (!running) return;
    if (running.stop) running.stop();
    else toast(SEM_PARADA[running.id] ?? "Este teste termina sozinho.");
  };

  const outputName = robot.tests.find((t) => t.id === outputId)?.label ?? "";

  return (
    <>
      <Card data-ocid="testes.card">
        <CardTitle>Testes</CardTitle>
        <div className="atencao mt-3">
          <IconWarning size={18} className="mt-px flex-none text-alerta" />
          <div>
            Com o robô parado, em “esperando” ou “pronto”. <b>Segure o robô</b>{" "}
            antes de girar as rodas ou ligar a {robot.words.fan}.
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={lock}
          onClick={() => setLock((v) => !v)}
          className={cn(
            "mt-2.5 flex w-full cursor-pointer items-center gap-3 rounded-xl border p-3 text-left text-texto transition-colors duration-200",
            lock
              ? "border-perigo-borda bg-perigo-fundo"
              : "border-borda bg-campo",
          )}
          data-ocid="testes.trava.switch"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[14.5px] font-semibold">
              Trava de segurança
            </span>
            <span className="mt-0.5 block text-[12.5px] leading-[1.4] text-fraco">
              {lockText}
            </span>
          </span>
          <span
            className={cn(
              "relative h-7 w-[46px] flex-none rounded-full transition-colors duration-200",
              lock ? "bg-perigo" : "bg-borda-forte",
            )}
          >
            <span
              className={cn(
                "absolute top-[3px] left-[3px] h-[22px] w-[22px] rounded-full bg-parar-txt shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform duration-200",
                lock && "translate-x-[18px]",
              )}
            />
          </span>
        </button>

        <div className="mt-3 grid grid-cols-2 gap-2" data-ocid="testes.list">
          {robot.tests.map((test, i) => {
            const active = running?.id === test.id;
            const locked = test.danger && !lock;
            return (
              <button
                key={test.id}
                type="button"
                onClick={() => void press(test)}
                aria-disabled={locked}
                className={cn(
                  "flex min-h-[84px] min-w-0 cursor-pointer flex-col items-start gap-1 rounded-[14px] border p-3 text-left text-texto transition-colors duration-150",
                  active
                    ? "border-perigo bg-perigo-fundo"
                    : test.danger
                      ? "border-perigo-borda bg-perigo-fundo"
                      : "border-borda bg-campo hover:bg-campo-hover",
                  locked && "opacity-[0.55]",
                )}
                data-ocid={`testes.item.${i + 1}`}
              >
                <span
                  className={cn(
                    "flex items-center gap-[7px] text-[14.5px] font-semibold",
                    test.danger ? "text-perigo-txt" : "text-texto",
                  )}
                >
                  {locked && (
                    <IconLock
                      size={14}
                      strokeWidth={2.2}
                      className="flex-none"
                    />
                  )}
                  {test.label}
                  {active && (
                    <span className="h-2 w-2 flex-none rounded-full bg-perigo" />
                  )}
                </span>
                <span className="text-pretty text-[12px] leading-[1.35] text-fraco">
                  {testDescription(robot, test)}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card data-ocid="testes.saida.card">
        <div className="flex items-center justify-between gap-2.5">
          <CardTitle>Saída</CardTitle>
          <span className="text-[12px] text-fraco">{outputName}</span>
        </div>
        <pre
          role="log"
          className={cn(
            "saida-console mt-2.5 mb-0 min-h-[72px] leading-[1.5]",
            outputId === null && "text-fraco",
          )}
          data-ocid="testes.saida.panel"
        >
          {outputId === null ? "Escolha um teste." : lines.join("\n")}
        </pre>
      </Card>

      {running && <StopBar text={running.text} onStop={stop} />}
    </>
  );
}
