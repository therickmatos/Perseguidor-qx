import { useLocal } from "@/hooks/useConexao";
import { TAB_ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { conectar, escolherAparelho } from "@/robo/gerente";
import { recursosDoNavegador } from "@/robo/transporte";
import type { RobotProfile, Via } from "@/types";
import { useNavigate } from "@tanstack/react-router";

interface RobotCardProps {
  robot: RobotProfile;
  desktop: boolean;
}

/** Grade de botões de ligação; cada um abre a área do próprio robô em Ajustes. */
function ConnectionButtons({ robot, desktop }: RobotCardProps) {
  const layout = desktop ? robot.connections.desktop : robot.connections.mobile;
  const noteId = `ble-${robot.id}`;
  const navigate = useNavigate();
  const { lastTab } = useLocal(robot.id);
  const recursos = recursosDoNavegador();
  const falta = (via: Via) =>
    (via === "ble" && !recursos.bluetooth) || (via === "usb" && !recursos.serial);
  const faltando = layout.buttons.filter((b) => falta(b.via));

  // A janela de escolha do navegador só abre dentro do clique: pede o
  // aparelho aqui e já entra na área do robô, que mostra o andamento.
  const abrir = (via: Via) => {
    conectar(robot, via, escolherAparelho(robot, via));
    void navigate({
      to: TAB_ROUTES[lastTab && lastTab !== "terminal" ? lastTab : "ajustes"],
      params: { robotId: robot.id },
      search: { via },
    });
  };

  return (
    <>
      <div
        className={cn("grid gap-2", desktop ? "mt-4" : "mt-3")}
        style={{ gridTemplateColumns: layout.columns }}
      >
        {layout.buttons.map((b) =>
          falta(b.via) ? (
            <button
              key={b.via}
              type="button"
              disabled
              aria-label={`${b.label} — ${robot.name}`}
              aria-describedby={noteId}
              className="btn btn-indisponivel px-1"
              data-ocid={`escolha.${robot.id}.${b.via}_button`}
            >
              {b.label}
            </button>
          ) : (
            <button
              key={b.via}
              type="button"
              onClick={() => abrir(b.via)}
              aria-label={`${b.label} — ${robot.name}`}
              className={cn("btn px-1", b.primary && "btn-primario")}
              data-ocid={`escolha.${robot.id}.${b.via}_button`}
            >
              {b.label}
            </button>
          ),
        )}
      </div>
      {faltando.length > 0 && (
        <p id={noteId} className="mt-2 text-[12.5px] leading-[1.4] text-fraco">
          {faltando.map((b) => b.label).join(" e ")}{" "}
          {faltando.length > 1 ? "não existem" : "não existe"} neste navegador. Use o
          Chrome ou o Edge{faltando.some((b) => b.via === "usb") ? " no computador" : ""}.
        </p>
      )}
    </>
  );
}

function RobotType({ robot, desktop }: RobotCardProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 font-semibold text-texto-2",
        desktop ? "mt-[5px] text-[13px]" : "mt-1 text-[12.5px]",
      )}
    >
      <span className="ponto-robo" />
      {robot.type}
    </div>
  );
}

/** Cartão de um robô na tela de escolha (celular: compacto; computador: com ficha). */
export function RobotCard({ robot, desktop }: RobotCardProps) {
  if (desktop) {
    return (
      <article
        className={cn("cartao cartao-robo", robot.colorClass)}
        data-ocid={`escolha.${robot.id}.card`}
      >
        <div className="foto-robo">
          <img src={robot.image} alt={robot.imageAlt} />
        </div>
        <h3 className="tit-robo mt-4 mb-0">{robot.name}</h3>
        <RobotType robot={robot} desktop />
        <dl className="mt-3.5 mb-0 grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-1.5 border-t border-linha pt-3.5 text-[13px] leading-[1.4]">
          {robot.specs.map((s) => (
            <div key={s.label} className="contents">
              <dt className="text-fraco">{s.label}</dt>
              <dd className="m-0">{s.value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex-1" />
        <ConnectionButtons robot={robot} desktop />
      </article>
    );
  }

  return (
    <article
      className={cn("cartao cartao-compacto", robot.colorClass)}
      data-ocid={`escolha.${robot.id}.card`}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-[76px] w-[76px] flex-none items-center justify-center rounded-[14px] bg-painel p-1.5 shadow-[inset_0_-3px_0_oklch(var(--robo-cor))]">
          <img
            src={robot.image}
            alt={robot.imageAlt}
            className="block h-full w-full object-contain"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="tit-secao m-0 text-base">{robot.name}</h2>
          <RobotType robot={robot} desktop={false} />
          <p className="mt-1 mb-0 text-pretty text-[12.5px] leading-[1.4] text-fraco">
            {robot.mobileDescription}
          </p>
        </div>
      </div>
      <ConnectionButtons robot={robot} desktop={false} />
    </article>
  );
}
