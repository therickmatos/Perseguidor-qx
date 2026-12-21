import "@/components/shared/painel.css";
import "@/components/sensores/sensores.css";
import { BarraAoVivo } from "@/components/sensores/BarraAoVivo";
import { Calibracao } from "@/components/sensores/Calibracao";
import { LeituraCrua } from "@/components/sensores/LeituraCrua";
import { useToast } from "@/components/shared/Toast";
import { useConexao } from "@/hooks/useConexao";
import {
  type Leitura,
  type LeituraCrua as Crua,
  lerLinhaCrua,
  lerLinhaSensores,
} from "@/robo/protocolo";
import type { Fluxo, Sessao } from "@/robo/sessao";
import type { RobotProfile } from "@/types";
import { useCallback, useEffect, useRef, useState } from "react";

type Modo = "parado" | "vivo" | "cru";

/** Quanto um canal cru precisa variar para ficar verde. */
const VARIACAO = { qx: 300, saturn: 60, dreamcast: 60 } as const;

const vazia = (n: number): Leitura => ({
  values: Array.from({ length: n }, () => 0),
  error: 0,
  seen: false,
  cross: false,
  markLeft: false,
  markRight: false,
});

function Sensores({
  robot,
  sessao,
}: {
  robot: RobotProfile;
  sessao: Sessao | null;
}) {
  const n = robot.sensorCount;
  const avisar = useToast();
  const { retrato } = useConexao();
  const [modo, setModo] = useState<Modo>("parado");
  const [leitura, setLeitura] = useState<Leitura>(() => vazia(n));
  const [temDados, setTemDados] = useState(false);
  const [crua, setCrua] = useState<Crua | null>(null);
  const [varia, setVaria] = useState<boolean[]>([]);
  const fluxo = useRef<Fluxo | null>(null);
  const faixa = useRef<{ min: number[]; max: number[] }>({ min: [], max: [] });

  const parar = useCallback(async () => {
    const f = fluxo.current;
    fluxo.current = null;
    if (f) {
      f.parar();
      await f.fim.catch(() => {});
    }
    setModo("parado");
  }, []);

  // Sair da aba para a leitura (o robô não fica escrevendo sozinho).
  useEffect(() => () => fluxo.current?.parar(), []);

  const comecar = async (novo: Modo) => {
    if (!sessao) return avisar("Conecte ao robô primeiro.");
    await parar();
    if (novo === "parado") return;
    setModo(novo);
    if (novo === "vivo") {
      const f = sessao.fluxo(
        "s",
        (l) => {
          const r = lerLinhaSensores(l, n);
          if (r) {
            setLeitura(r);
            setTemDados(true);
          } else if (/^calibre antes/.test(l)) {
            avisar(
              robot.id === "qx"
                ? "O robô respondeu “calibre antes”. Com SEM_CALIBRACAO 1 no config.h a barra ao vivo não funciona; use a Leitura crua."
                : "O robô respondeu “calibre antes”: aperte o botão 1 para calibrar.",
            );
          }
        },
        { calado: true, fim: (l) => /^calibre antes/.test(l) },
      );
      fluxo.current = f;
      f.fim
        .catch((e: Error) => avisar(e.message))
        .finally(() => {
          if (fluxo.current === f) {
            fluxo.current = null;
            setModo("parado");
          }
        });
    } else {
      faixa.current = { min: [], max: [] };
      setVaria([]);
      const lim = VARIACAO[robot.id];
      const f = sessao.fluxo(
        "r",
        (l) => {
          const r = lerLinhaCrua(l);
          if (!r) return;
          setCrua(r);
          const fx = faixa.current;
          setVaria(
            r.canais.map((v, c) => {
              fx.min[c] = Math.min(fx.min[c] ?? v, v);
              fx.max[c] = Math.max(fx.max[c] ?? v, v);
              return fx.max[c] - fx.min[c] > lim;
            }),
          );
        },
        { calado: true },
      );
      fluxo.current = f;
      f.fim
        .catch((e: Error) => avisar(e.message))
        .finally(() => {
          if (fluxo.current === f) {
            fluxo.current = null;
            setModo("parado");
          }
        });
    }
  };

  const cal = retrato.calibracao;
  return (
    <div className="pn" data-ocid="sensores.page">
      <header className="pn-topo">
        <h1>Sensores</h1>
        <p>
          O que a barra do robô enxerga agora. A leitura para sozinha quando
          você sai desta tela.
        </p>
      </header>
      <div className="pn-pilha">
        <BarraAoVivo
          robot={robot}
          reading={leitura}
          live={modo === "vivo"}
          hasData={temDados}
          lineColor={retrato.robo.corLinha}
          onToggle={() => void comecar(modo === "vivo" ? "parado" : "vivo")}
        />
        <LeituraCrua
          robot={robot}
          reading={crua}
          varies={varia}
          running={modo === "cru"}
          onToggle={() => void comecar(modo === "cru" ? "parado" : "cru")}
        />
        <Calibracao
          linhas={cal?.linhas ?? null}
          quando={cal?.quando ?? null}
          aceita={cal?.aceita ?? null}
        />
      </div>
    </div>
  );
}

export default function SensoresPage() {
  const { robot, sessao } = useConexao();
  return (
    <Sensores
      key={`${robot.id}-${sessao ? "s" : "x"}`}
      robot={robot}
      sessao={sessao}
    />
  );
}
