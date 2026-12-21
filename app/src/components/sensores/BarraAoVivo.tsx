import { signed } from "@/lib/robots";
import { cn } from "@/lib/utils";
import type { Leitura as Reading } from "@/robo/protocolo";
import type { RobotProfile } from "@/types";
import { type CSSProperties, useState } from "react";
import { BarraDesenho } from "./BarraDesenho";

interface SinalProps {
  label: string;
  /** Letra que o firmware usa (L, X, E, D). */
  flag: string;
  /** null antes da primeira leitura. */
  on: boolean | null;
  sim: string;
  nao: string;
  /** "nao" em vermelho (linha perdida). */
  naoPerigo?: boolean;
  ocid: string;
}

/** Célula de leitura de um sinal liga/desliga do robô. */
function Sinal({ label, flag, on, sim, nao, naoPerigo, ocid }: SinalProps) {
  return (
    <div className="pn-leitura" data-ocid={ocid}>
      <span className="rot">
        {label}
        <b>{flag}</b>
      </span>
      <span
        className={cn(
          "pn-leitura-val",
          on === true && "pn-tom-ok",
          on === false && naoPerigo && "pn-tom-perigo",
        )}
      >
        {on === null ? "—" : on ? sim : nao}
      </span>
    </div>
  );
}

interface BarraAoVivoProps {
  robot: RobotProfile;
  reading: Reading;
  live: boolean;
  /** Já chegou ao menos uma linha do robô. */
  hasData: boolean;
  /** linha branca ou preta, como o robô informou. */
  lineColor: string | null;
  onToggle: () => void;
}

export function BarraAoVivo({
  robot,
  reading,
  live,
  hasData,
  lineColor,
  onToggle,
}: BarraAoVivoProps) {
  const [drawing, setDrawing] = useState(true);
  const n = robot.sensorCount;
  const isQre = n === 8;
  const range = robot.errorRange;
  const ratio = Math.max(-1, Math.min(1, reading.error / range));
  const dado = (v: boolean) => (hasData ? v : null);

  return (
    <section aria-labelledby="sn-vivo" data-ocid="sensores.vivo.card">
      <div className="pn-grupo-topo">
        <span className="pn-grupo-num">01</span>
        <h2 id="sn-vivo">Barra ao vivo</h2>
        <span className="pn-grupo-conta">
          {isQre ? "QRE-8D · 8 sensores" : `Barra V1 · ${n} sensores`}
          {lineColor ? ` · linha ${lineColor.toLowerCase()}` : ""}
        </span>
        <span className="pn-espaco" />
        {live && (
          <span className="pn-vivo" data-ocid="sensores.vivo.loading_state">
            <span className="ponto ponto-vivo" />
            ao vivo
          </span>
        )}
      </div>

      <div className="pn-painel">
        <div
          className="sn-barras"
          style={{ "--n": n } as CSSProperties}
          data-ocid="sensores.barras.list"
        >
          {reading.values.map((v, i) => {
            const name = `S${i}`;
            return (
              <div
                key={name}
                className={cn("sn-barra", v > 128 && "sn-barra-on")}
                title={`${name}: ${v}`}
              >
                <span className="sn-barra-val">{v}</span>
                <div className="sn-barra-tubo">
                  <div
                    className="sn-barra-nivel"
                    style={{ height: `${((v / 255) * 100).toFixed(1)}%` }}
                  />
                </div>
                <span className="sn-barra-nome">{name}</span>
              </div>
            );
          })}
        </div>

        {drawing && (
          <div className="sn-desenho">
            <BarraDesenho values={reading.values} />
            {isQre && (
              <p className="pn-painel-nota">
                Furos (em laranja) a 69,9 mm: medida a conferir.
              </p>
            )}
          </div>
        )}

        <div
          className="sn-erro"
          style={{ "--p": (ratio + 1) / 2 } as CSSProperties}
          role="meter"
          aria-label="Erro"
          aria-valuemin={-range}
          aria-valuemax={range}
          aria-valuenow={reading.error}
        >
          <div className="sn-erro-trilho">
            <span className="sn-erro-zero" />
            <span className="sn-erro-preenche" />
            <span className="sn-erro-cursor" />
          </div>
          <div className="sn-erro-faixa">
            <span>−{range}</span>
            <span>0</span>
            <span>+{range}</span>
          </div>
        </div>

        <div className="pn-leituras pn-leituras-embutida">
          <div className="pn-leitura" data-ocid="sensores.erro.card">
            <span className="rot">Erro</span>
            <span className="pn-leitura-val">
              {hasData ? signed(reading.error) : "—"}
            </span>
          </div>
          <Sinal
            label="Linha"
            flag="L"
            on={dado(reading.seen)}
            sim="vista"
            nao="perdida"
            naoPerigo
            ocid="sensores.linha.card"
          />
          <Sinal
            label="Faixa"
            flag="X"
            on={dado(reading.cross)}
            sim="sim"
            nao="não"
            ocid="sensores.faixa.card"
          />
          {robot.features.sideMarks && (
            <>
              <Sinal
                label="Marca E"
                flag="E"
                on={dado(reading.markLeft)}
                sim="sim"
                nao="não"
                ocid="sensores.marca_e.card"
              />
              <Sinal
                label="Marca D"
                flag="D"
                on={dado(reading.markRight)}
                sim="sim"
                nao="não"
                ocid="sensores.marca_d.card"
              />
            </>
          )}
        </div>

        <div className="pn-rodape">
          <span>
            0 = fundo, 255 = em cima da linha.
            {!hasData && " Começar pede a leitura ao robô (comando s)."}
          </span>
          <div className="pn-rodape-acoes">
            <button
              type="button"
              className="pn-link"
              aria-pressed={drawing}
              onClick={() => setDrawing((d) => !d)}
              data-ocid="sensores.desenho.toggle"
            >
              {drawing ? "Esconder desenho" : "Mostrar desenho"}
            </button>
            <button
              type="button"
              className={cn("pn-btn", !live && "pn-btn-primario")}
              onClick={onToggle}
              data-ocid="sensores.vivo.toggle"
            >
              {live ? "Parar" : "Começar"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
