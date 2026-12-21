import { useEffect, useRef, useState } from "react";
import {
  ConnectionButtons,
  RenderRobot,
  RobotCard,
} from "@/components/escolha/RobotCard";
import { IconX, Svg } from "@/components/shared/Icons";
import { TemaBotao } from "@/components/shared/TemaBotao";
import logo from "@/assets/images/trifasicos.webp";
import logoClaro from "@/assets/images/trifasicos-claro.webp";
import { ROBOT_LIST } from "@/lib/robots";
import { recursosDoNavegador } from "@/robo/transporte";
import { useTema } from "@/lib/tema";
import type { RobotProfile } from "@/types";
import "./escolha.css";

/** No tema claro o logo é a versão em azul-marinho, sem o contorno azul. */
function Brand() {
  const { tema } = useTema();
  const claro = tema === "claro";
  return (
    <span className="brand">
      <img
        src={claro ? logoClaro : logo}
        className={claro ? "claro" : undefined}
        alt="Trifásicos · Grupo de Robótica"
      />
    </span>
  );
}

let shown = false;
function Intro() {
  const [visible, setVisible] = useState(!shown);
  useEffect(() => {
    shown = true;
    const timer = window.setTimeout(() => setVisible(false), 1550);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <div className="intro" role="status" aria-label="Carregando robôs">
      <Brand />
      <span className="spinner">
        {Array.from({ length: 8 }, (_, i) => (
          <i
            key={i}
            style={{ transform: `rotate(${45 * i}deg)`, opacity: (i + 1) / 8 }}
          />
        ))}
      </span>
    </div>
  );
}

function Waves() {
  return (
    <svg
      className="waves"
      aria-hidden="true"
      viewBox="0 0 1440 250"
      preserveAspectRatio="none"
      fill="none"
    >
      {Array.from({ length: 24 }, (_, i) => (
        <path
          key={i}
          d={`M-20 ${70 + i * 5} C170 ${-80 + i * 7} 280 ${300 - i * 7} 490 130 S820 10 960 120 S1220 ${-90 + i * 12} 1460 ${135 - i * 4}`}
        />
      ))}
    </svg>
  );
}

function Guide() {
  const resources = recursosDoNavegador();
  return (
    <>
      <h2 id="dialog-title">Guia de conexão</h2>
      <h3>USB e HC-05 · {resources.serial ? "Disponível" : "Indisponível"}</h3>
      <p>
        Conecte o cabo USB ou pareie o HC-05 com o computador para usar o Saturn
        ou o Dreamcast. Selecione a porta no navegador e aguarde a placa
        reiniciar. O QX também aceita USB.
      </p>
      <h3>
        Bluetooth LE · {resources.bluetooth ? "Disponível" : "Indisponível"}
      </h3>
      <p>
        Ative o Bluetooth, escolha o Perseguidor QX e selecione o dispositivo na
        janela do navegador.
      </p>
      <h3>Simulado</h3>
      <p>
        Escolha qualquer modelo e clique em Simulado para explorar os controles
        sem um robô conectado.
      </p>
      <p className="mt-5">
        Se uma conexão estiver indisponível, experimente o Chrome ou o Edge no
        computador.
      </p>
    </>
  );
}

export default function EscolhaPage() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [robot, setRobot] = useState<RobotProfile>();
  function open(model?: RobotProfile) {
    setRobot(model);
    dialog.current?.showModal();
  }
  return (
    <div className="garage" data-ocid="escolha.page">
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="logo-alpha" colorInterpolationFilters="sRGB">
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 4 0 1 -1.68" />
        </filter>
      </svg>
      <header>
        <Brand />
        <button className="guide" onClick={() => open()}>
          <Svg size={18}>
            <circle cx="12" cy="12" r="9.5" />
            <path d="M9.3 9a2.8 2.8 0 1 1 4.2 2.4Q12 12.2 12 14m0 3v.1" />
          </Svg>
          Guia de conexão
        </button>
        <TemaBotao />
      </header>
      <main>
        <div className="headline">
          <Waves />
          <h1>Escolha seu robô</h1>
          <p>Selecione um modelo para conectar ou simular.</p>
        </div>
        <div className="machines" data-ocid="escolha.robots.list">
          {ROBOT_LIST.map((model) => (
            <RobotCard
              key={model.id}
              robot={model}
              choose={() => open(model)}
            />
          ))}
        </div>
      </main>
      <footer data-ocid="escolha.navegador.section">
        <span>
          Trifásicos <b>/</b> Robôs de linha
        </span>
        <div>
          {[
            ["USB", recursosDoNavegador().serial],
            ["Bluetooth LE", recursosDoNavegador().bluetooth],
          ].map(([name, ok]) => (
            <span
              key={String(name)}
              title={
                ok
                  ? "Disponível neste navegador"
                  : "Indisponível neste navegador"
              }
            >
              <i className={ok ? "supported" : ""} />
              {name}
              <span className="sr-only">
                {ok ? " disponível" : " indisponível"}
              </span>
            </span>
          ))}
        </div>
      </footer>
      <dialog
        ref={dialog}
        aria-labelledby="dialog-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <section>
          <button
            className="close"
            aria-label="Fechar"
            onClick={() => dialog.current?.close()}
          >
            <IconX size={18} />
          </button>
          {robot ? (
            <>
              <RenderRobot robot={robot} />
              <h2 id="dialog-title">{robot.name}</h2>
              <dl>
                {robot.specs.map((s) => (
                  <div key={s.label}>
                    <dt>{s.label}</dt>
                    <dd>{s.value}</dd>
                  </div>
                ))}
              </dl>
              <h3>Como deseja conectar?</h3>
              {robot.restartsOnUsb && (
                <p>A placa reinicia ao conectar por USB.</p>
              )}
              <ConnectionButtons robot={robot} />
            </>
          ) : (
            <Guide />
          )}
        </section>
      </dialog>
      <Intro />
    </div>
  );
}
