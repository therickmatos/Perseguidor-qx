import { Svg } from "@/components/shared/Icons";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useLocal } from "@/hooks/useConexao";
import { TAB_ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { conectar, escolherAparelho } from "@/robo/gerente";
import { recursosDoNavegador } from "@/robo/transporte";
import type { RobotProfile, Via } from "@/types";
import { useNavigate } from "@tanstack/react-router";

type Props = { robot: RobotProfile };

export function RenderRobot({ robot }: Props) {
  return (
    <span className="render-robot">
      <img
        className={robot.id === "qx" ? "" : "montage"}
        src={robot.image}
        alt={robot.imageAlt}
      />
    </span>
  );
}

export function RobotCard({ robot, choose }: Props & { choose: () => void }) {
  return (
    <button
      className="machine"
      onClick={choose}
      data-ocid={`escolha.${robot.id}.card`}
      aria-haspopup="dialog"
    >
      <span className="category">
        <Svg size={19}>
          {robot.features.sideMarks ? (
            <>
              <circle cx="5" cy="18" r="2.3" />
              <circle cx="19" cy="6" r="2.3" />
              <path d="M7.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7.5" />
            </>
          ) : (
            <>
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="2.5" />
              <path d="M12 1v5m0 12v5M1 12h5m12 0h5" />
            </>
          )}
        </Svg>
        {robot.type}
      </span>
      <RenderRobot robot={robot} />
      <span className="machine-meta">
        <span>
          <strong>
            {robot.id === "qx" ? "Perseguidor QX" : robot.shortName}
          </strong>
          <span className="spec">
            {robot.specs[0].value} <b>·</b> {robot.sensorCount} sensores
          </span>
        </span>
        <span className="go">
          <Svg>
            <path d="M4 12h16m-7-7 7 7-7 7" />
          </Svg>
        </span>
      </span>
    </button>
  );
}

export function ConnectionButtons({
  robot,
  onChoose,
}: Props & { onChoose?: () => void }) {
  const desktop = useIsDesktop();
  const layout = desktop ? robot.connections.desktop : robot.connections.mobile;
  const noteId = `ble-${robot.id}`;
  const navigate = useNavigate();
  const { lastTab } = useLocal(robot.id);
  const recursos = recursosDoNavegador();
  const falta = (via: Via) =>
    (via === "ble" && !recursos.bluetooth) ||
    (via === "usb" && !recursos.serial);
  const faltando = layout.buttons.filter((b) => falta(b.via));
  const primary = layout.buttons.find((b) => !falta(b.via));

  // A janela de escolha do navegador só abre dentro do clique: pede o
  // aparelho aqui e já entra na área do robô, que mostra o andamento.
  const abrir = (via: Via) => {
    onChoose?.();
    conectar(robot, via, escolherAparelho(robot, via));
    void navigate({
      to: TAB_ROUTES[lastTab && lastTab !== "terminal" ? lastTab : "ajustes"],
      params: { robotId: robot.id },
      search: { via },
    });
  };

  return (
    <>
      <div className="grid gap-2 mt-5">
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
              className={cn("btn px-1", primary === b && "btn-primario")}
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
          {faltando.length > 1 ? "indisponíveis" : "indisponível"} neste
          navegador. Experimente o Chrome ou o Edge
          {faltando.some((b) => b.via === "usb") ? " no computador" : ""}.
        </p>
      )}
    </>
  );
}
