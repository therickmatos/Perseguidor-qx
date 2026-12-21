import { IconLock, IconWarning } from "@/components/shared/Icons";
import { useToast } from "@/components/shared/Toast";
import "@/components/shared/painel.css";
import "./testes.css";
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
        setRunning({
          id: test.id,
          text: "rodas girando · termina sozinho",
          stop: null,
        });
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
          text: isEdf
            ? "EDF ligada, 15 s"
            : test.id === "ir"
              ? "esperando quadros"
              : "lendo",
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
      <div className="pn" data-ocid="testes.page">
        <header className="pn-topo">
          <h1>Testes</h1>
          <p>Com o robô parado, em “esperando” ou “pronto”.</p>
        </header>
        <p className="pn-aviso" role="note">
          <IconWarning size={16} />
          <span>
            <b>Segure o robô</b> antes de girar as rodas ou ligar a{" "}
            {robot.words.fan}.
          </span>
        </p>

        <div className="pn-pilha">
          <section aria-labelledby="ts-testes" data-ocid="testes.card">
            <div className="pn-grupo-topo">
              <span className="pn-grupo-num">01</span>
              <h2 id="ts-testes">Testes do robô</h2>
              <span className="pn-grupo-conta">{robot.tests.length}</span>
            </div>
            <div className="pn-painel">
              <button
                type="button"
                role="switch"
                aria-checked={lock}
                onClick={() => setLock((v) => !v)}
                className="ts-trava"
                data-ocid="testes.trava.switch"
              >
                <span className="ts-icone">
                  <IconLock size={15} strokeWidth={2.2} />
                </span>
                <span>
                  <span className="ts-nome">Trava de segurança</span>
                  <span className="ts-desc">{lockText}</span>
                </span>
                <span className="ts-chave" aria-hidden="true" />
              </button>

              <ul className="ts-lista" data-ocid="testes.list">
                {robot.tests.map((test, i) => {
                  const active = running?.id === test.id;
                  const locked = test.danger && !lock;
                  return (
                    <li key={test.id}>
                      <button
                        type="button"
                        onClick={() => void press(test)}
                        aria-disabled={locked}
                        className={cn(
                          "ts-teste",
                          test.danger && !locked && "ts-perigo",
                          active && "ts-rodando",
                        )}
                        data-ocid={`testes.item.${i + 1}`}
                      >
                        <span className="ts-icone" aria-hidden="true">
                          {locked ? (
                            <IconLock size={14} strokeWidth={2.2} />
                          ) : active ? (
                            <span className="ponto ponto-vivo" />
                          ) : (
                            String(i + 1).padStart(2, "0")
                          )}
                        </span>
                        <span>
                          <span className="ts-nome">{test.label}</span>
                          <span className="ts-desc">
                            {testDescription(robot, test)}
                          </span>
                        </span>
                        <span className="ts-estado">
                          {active ? "rodando" : locked ? "travado" : "rodar"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>

          <section aria-labelledby="ts-saida" data-ocid="testes.saida.card">
            <div className="pn-grupo-topo">
              <span className="pn-grupo-num">02</span>
              <h2 id="ts-saida">Saída</h2>
              <span className="pn-espaco" />
              {outputName && <span className="pn-etiqueta">{outputName}</span>}
            </div>
            <div className="pn-painel">
              <pre
                role="log"
                className={cn(
                  "ts-saida",
                  outputId === null && "ts-saida-vazia",
                )}
                data-ocid="testes.saida.panel"
              >
                {outputId === null ? "Escolha um teste." : lines.join("\n")}
              </pre>
            </div>
          </section>
        </div>
      </div>

      {running && <StopBar text={running.text} onStop={stop} />}
    </>
  );
}
