import { RobotCard } from "@/components/escolha/RobotCard";
import { IconCheck, IconInfo, IconX } from "@/components/shared/Icons";
import { MicroLabel, Pill } from "@/components/shared/primitives";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import icone from "@/assets/images/icone.svg";
import { ROBOT_LIST } from "@/lib/robots";
import { recursosDoNavegador } from "@/robo/transporte";

const PILULA_MOVEL = "h-[26px] px-2.5 text-[12.5px]";

/** Pílulas "Neste navegador": o que este navegador tem de verdade. */
function Recursos({ className }: { className?: string }) {
  const { serial, bluetooth } = recursosDoNavegador();
  return (
    <>
      <Pill variant={serial ? "ok" : "normal"} className={className}>
        {serial ? <IconCheck /> : <IconX />}
        {serial ? "USB e HC-05" : "sem USB"}
      </Pill>
      <Pill variant={bluetooth ? "ok" : "normal"} className={className}>
        {bluetooth ? <IconCheck /> : <IconX />}
        {bluetooth ? "Bluetooth LE" : "sem Bluetooth LE"}
      </Pill>
    </>
  );
}

function DesktopEscolha() {
  return (
    <>
      <header className="border-b border-linha bg-fundo">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-3.5 px-6 pt-[18px] pb-4">
          <img
            src={icone}
            alt=""
            width={42}
            height={42}
            className="block rounded-xl shadow-[0_0_0_1px_oklch(var(--linha))]"
          />
          <div className="min-w-0 flex-[1_1_240px]">
            <h1 className="tit-app m-0 text-[21px] leading-[1.1]">
              Robôs de linha
            </h1>
            <p className="mt-[5px] mb-0 text-[13px] text-fraco">
              Ajuste o Saturn, o Dreamcast e o Perseguidor-qx pelo mesmo
              console.
            </p>
          </div>
          <div
            className="flex flex-wrap items-center gap-2"
            data-ocid="escolha.navegador.section"
          >
            <MicroLabel className="inline">Neste navegador</MicroLabel>
            <Recursos />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1100px] px-6 pt-7 pb-10">
        <h2 className="tit-secao mt-0 mb-4 text-[17px]">Escolha o robô</h2>
        <div
          className="grid gap-4"
          style={{
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
          }}
          data-ocid="escolha.robots.list"
        >
          {ROBOT_LIST.map((robot) => (
            <RobotCard key={robot.id} robot={robot} desktop />
          ))}
        </div>
        <div className="nota mt-5">
          <IconInfo className="mt-0.5 flex-none text-fraco" />
          <span>
            USB e HC-05 usam o Web Serial a 115200 e o Bluetooth LE do
            Perseguidor-qx usa o Web Bluetooth: os dois existem no Chrome e no
            Edge (Firefox e Safari não têm). O HC-05 precisa estar pareado com o
            computador. No Saturn e no Dreamcast, abrir a USB reinicia a placa e o
            app espera o robô voltar. O Simulado funciona sem hardware.
          </span>
        </div>
      </main>
    </>
  );
}

function MobileEscolha() {
  return (
    <>
      <header className="flex items-center gap-3 border-b border-linha px-4 pt-[18px] pb-3.5">
        <img
          src={icone}
          alt=""
          width={40}
          height={40}
          className="block rounded-[11px] shadow-[0_0_0_1px_oklch(var(--campo-hover))]"
        />
        <div className="min-w-0 flex-1">
          <h1 className="tit-app m-0 text-[19px]">Robôs de linha</h1>
          <p className="mt-[5px] mb-0 text-[12.5px] text-fraco">
            Escolha o robô e como ligar
          </p>
        </div>
      </header>
      <main className="mx-auto flex max-w-[720px] flex-col gap-3 px-4 pt-3.5 pb-5">
        <div
          className="flex flex-wrap items-center gap-2"
          data-ocid="escolha.navegador.section"
        >
          <MicroLabel className="mr-0.5 inline">Neste navegador</MicroLabel>
          <Recursos className={PILULA_MOVEL} />
        </div>
        {ROBOT_LIST.map((robot) => (
          <RobotCard key={robot.id} robot={robot} desktop={false} />
        ))}
        <div className="nota rounded-xl p-3 text-[12.5px] leading-[1.45]">
          <IconInfo className="mt-px flex-none text-fraco" />
          <span>
            No Saturn e no Dreamcast, abrir a USB reinicia a placa: o app espera
            o robô voltar. O Simulado funciona sem hardware.
          </span>
        </div>
      </main>
    </>
  );
}

export default function EscolhaPage() {
  const desktop = useIsDesktop();
  return (
    <div className="min-h-dvh" data-ocid="escolha.page">
      {desktop ? <DesktopEscolha /> : <MobileEscolha />}
    </div>
  );
}
