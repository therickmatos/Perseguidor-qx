import { IconChevron } from "@/components/shared/Icons";
import { useToast } from "@/components/shared/Toast";
import { Card, CardTitle, Hint } from "@/components/shared/primitives";
import { cn } from "@/lib/utils";
import { apagarPerfil, guardarPerfil } from "@/robo/armazem";
import type { RobotProfile } from "@/types";
import { type ChangeEvent, type FormEvent, useRef, useState } from "react";
import { downloadProfiles, parseProfiles, profileToMap } from "./profileFiles";
import type { Ajustes } from "./useAjustes";

interface ProfilesCardProps {
  robot: RobotProfile;
  ajustes: Ajustes;
  desktop: boolean;
}

/** Perfis com nome deste robô, e a volta aos valores de fábrica. */
export function ProfilesCard({ robot, ajustes, desktop }: ProfilesCardProps) {
  const avisar = useToast();
  const profiles = ajustes.local.profiles;
  const savingProfile = false;
  const [selected, setSelected] = useState("");
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const current =
    profiles.find((p) => p.name === selected) ?? profiles[0] ?? null;

  const send = () => {
    if (!current) return avisar("Escolha um perfil.");
    ajustes.apply(profileToMap(robot, current));
    avisar(`Perfil “${current.name}” no robô. Salvar grava.`);
  };

  const keep = (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (clean === "") return avisar("Dê um nome ao perfil.");
    guardarPerfil(robot.id, clean, ajustes.working);
    setSelected(clean);
    setNaming(false);
    avisar("Perfil guardado.");
  };

  const exportAll = () => {
    if (profiles.length === 0) return avisar("Nenhum perfil para exportar.");
    downloadProfiles(robot, profiles);
  };

  const importFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const list = parseProfiles(robot, await file.text());
    if (!list) return avisar("Este arquivo não tem perfis deste robô.");
    for (const item of list) guardarPerfil(robot.id, item.name, item.params);
    setSelected(list[0].name);
    avisar(
      list.length === 1
        ? "1 perfil importado."
        : `${list.length} perfis importados.`,
    );
  };

  const remove = () => {
    if (!current) return avisar("Escolha um perfil.");
    apagarPerfil(robot.id, current.name);
    avisar("Perfil apagado.");
  };

  const factory = () => void ajustes.factory();

  const select = (
    <label
      className={cn(
        "relative block min-w-0",
        desktop ? "flex-[1_1_200px]" : "mt-3",
      )}
    >
      <span className="sr-only">Perfil</span>
      <select
        className={cn("campo-input campo-select", !desktop && "h-[46px]")}
        value={current?.name ?? ""}
        onChange={(e) => setSelected(e.target.value)}
        data-ocid="ajustes.profiles.select"
      >
        {profiles.length === 0 && <option value="">(nenhum perfil)</option>}
        {profiles.map((p) => (
          <option key={p.name} value={p.name}>
            {p.name}
          </option>
        ))}
      </select>
      <IconChevron
        className={cn(
          "pointer-events-none absolute right-3.5 text-fraco",
          desktop ? "top-[13px]" : "top-3.5",
        )}
      />
    </label>
  );

  const mainButtons = (
    <>
      <button
        type="button"
        className={cn("btn", desktop && "text-sm")}
        onClick={send}
        data-ocid="ajustes.profiles.send_button"
      >
        Mandar ao robô
      </button>
      <button
        type="button"
        className={cn("btn", desktop && "text-sm")}
        aria-expanded={naming}
        onClick={() => {
          setName(current?.name ?? "");
          setNaming(true);
        }}
        data-ocid="ajustes.profiles.open_modal_button"
      >
        Guardar atual
      </button>
    </>
  );

  const factoryButton = (
    <button
      type="button"
      className={cn(
        "btn btn-perigo",
        desktop ? "btn-pequeno h-[38px] text-sm" : "btn-largo",
      )}
      onClick={factory}
      data-ocid="ajustes.factory_button"
    >
      Valores de fábrica
    </button>
  );

  return (
    <Card data-ocid="ajustes.profiles.panel">
      {desktop ? (
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <CardTitle>Perfis neste aparelho</CardTitle>
          <span className="text-[12.5px] text-fraco">
            guardados neste navegador · JSON para exportar
          </span>
        </div>
      ) : (
        <>
          <CardTitle>Perfis neste aparelho</CardTitle>
          <Hint className="mt-1.5">
            Um conjunto de parâmetros com nome, guardado neste navegador.
          </Hint>
        </>
      )}

      {desktop ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {select}
          {mainButtons}
        </div>
      ) : (
        <>
          {select}
          <div className="mt-2 grid grid-cols-2 gap-2">{mainButtons}</div>
        </>
      )}

      {naming && (
        <form
          className="mt-2 rounded-xl border border-borda bg-painel p-3"
          onSubmit={keep}
          onKeyDown={(e) => e.key === "Escape" && setNaming(false)}
          data-ocid="ajustes.profiles.dialog"
        >
          <label className="flex flex-col gap-1.5">
            <span className="rot">Nome do perfil</span>
            <input
              // biome-ignore lint/a11y/noAutofocus: o campo abre a pedido do usuário
              autoFocus
              type="text"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="campo-input w-full text-[14.5px]"
              data-ocid="ajustes.profiles.input"
            />
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              className="btn"
              onClick={() => setNaming(false)}
              data-ocid="ajustes.profiles.cancel_button"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primario"
              disabled={savingProfile}
              data-ocid="ajustes.profiles.confirm_button"
            >
              Guardar
            </button>
          </div>
        </form>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-1">
        <button
          type="button"
          className={cn("btn btn-texto", !desktop && "h-10 rounded-[10px]")}
          onClick={exportAll}
          data-ocid="ajustes.profiles.export_button"
        >
          Exportar
        </button>
        <button
          type="button"
          className={cn("btn btn-texto", !desktop && "h-10 rounded-[10px]")}
          onClick={() => fileRef.current?.click()}
          data-ocid="ajustes.profiles.upload_button"
        >
          Importar
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={importFile}
          tabIndex={-1}
          aria-hidden="true"
        />
        {!desktop && <span className="flex-1" />}
        <button
          type="button"
          className={cn(
            "btn btn-texto btn-texto-perigo",
            !desktop && "h-10 rounded-[10px]",
          )}
          onClick={remove}
          data-ocid="ajustes.profiles.delete_button"
        >
          Apagar perfil
        </button>
        {desktop && (
          <>
            <span className="flex-1" />
            {factoryButton}
          </>
        )}
      </div>

      {!desktop && (
        <>
          <div className="separador mb-3 mt-2.5" />
          {factoryButton}
        </>
      )}
      <p className="m-0 mt-2 text-[12.5px] leading-[1.45] text-fraco">
        Manda <code>padrao</code> ao robô. Não grava sozinho.
      </p>
    </Card>
  );
}
