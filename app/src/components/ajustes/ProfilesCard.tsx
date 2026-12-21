import { useToast } from "@/components/shared/Toast";
import { diffParams, formatParam } from "@/lib/robots";
import { apagarPerfil, guardarPerfil } from "@/robo/armazem";
import type { Profile, RobotProfile } from "@/types";
import { type ChangeEvent, type FormEvent, useRef, useState } from "react";
import { downloadProfiles, parseProfiles, profileToMap } from "./profileFiles";
import type { Ajustes } from "./useAjustes";

interface ProfilesCardProps {
  robot: RobotProfile;
  ajustes: Ajustes;
}

/** Os três primeiros valores do perfil, para reconhecer de relance. */
function resumo(robot: RobotProfile, profile: Profile): string {
  const map = profileToMap(robot, profile);
  return robot.order
    .filter((n) => n in map)
    .slice(0, 3)
    .map((n) => `${n} ${formatParam(robot.defs[n], map[n])}`)
    .join(" · ");
}

/** Perfis com nome deste robô, e a volta aos valores de fábrica. */
export function ProfilesCard({ robot, ajustes }: ProfilesCardProps) {
  const avisar = useToast();
  const profiles = ajustes.local.profiles;
  const [name, setName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const send = (profile: Profile) => {
    ajustes.apply(profileToMap(robot, profile));
    avisar(`Perfil “${profile.name}” no robô. Salvar grava.`);
  };

  const keep = (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (clean === "") return avisar("Dê um nome ao perfil.");
    const existe = profiles.some((p) => p.name === clean);
    guardarPerfil(robot.id, clean, ajustes.working);
    setName("");
    avisar(existe ? `Perfil “${clean}” atualizado.` : "Perfil guardado.");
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
    avisar(
      list.length === 1
        ? "1 perfil importado."
        : `${list.length} perfis importados.`,
    );
  };

  const remove = (profile: Profile) => {
    apagarPerfil(robot.id, profile.name);
    avisar(`Perfil “${profile.name}” apagado.`);
  };

  return (
    <div className="aj-pilha">
      <section className="aj-grupo" data-ocid="ajustes.profiles.panel">
        <header className="aj-grupo-topo">
          <h2>Perfis neste navegador</h2>
          <span className="aj-grupo-conta">{profiles.length}</span>
          <span className="flex-1" />
          <button
            type="button"
            className="aj-link"
            onClick={() => fileRef.current?.click()}
            data-ocid="ajustes.profiles.upload_button"
          >
            Importar
          </button>
          <button
            type="button"
            className="aj-link"
            onClick={exportAll}
            disabled={profiles.length === 0}
            data-ocid="ajustes.profiles.export_button"
          >
            Exportar JSON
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
        </header>

        <div className="aj-painel">
          <form
            className="aj-guardar"
            onSubmit={keep}
            data-ocid="ajustes.profiles.dialog"
          >
            <label htmlFor="aj-perfil-nome" className="rot">
              Guardar os valores atuais como
            </label>
            <div className="aj-campo-linha">
              <input
                id="aj-perfil-nome"
                type="text"
                maxLength={40}
                placeholder="ex.: pista lisa, bateria cheia"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="aj-campo"
                data-ocid="ajustes.profiles.input"
              />
              <button
                type="submit"
                className="aj-btn"
                data-ocid="ajustes.profiles.confirm_button"
              >
                Guardar
              </button>
            </div>
          </form>

          {profiles.length === 0 ? (
            <p className="aj-vazio aj-vazio-painel">
              Nenhum perfil guardado. Um perfil é um conjunto de parâmetros com
              nome, para voltar a ele depois ou passar para outro computador.
            </p>
          ) : (
            <ul className="aj-perfis">
              {profiles.map((profile, i) => {
                const map = profileToMap(robot, profile);
                const diff = diffParams(
                  robot,
                  map,
                  Object.fromEntries(
                    Object.keys(map).map((k) => [k, ajustes.working[k]]),
                  ),
                ).length;
                return (
                  <li
                    key={profile.name}
                    className="aj-perfil"
                    data-ocid={`ajustes.profiles.item.${i + 1}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="aj-perfil-nome">
                        {profile.name}
                        {diff === 0 ? (
                          <span className="aj-perfil-igual">em uso</span>
                        ) : (
                          <span className="aj-perfil-dif">
                            {diff === 1 ? "1 diferença" : `${diff} diferenças`}
                          </span>
                        )}
                      </div>
                      <div className="aj-perfil-resumo">
                        {resumo(robot, profile)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="aj-btn"
                      onClick={() => send(profile)}
                      disabled={diff === 0}
                      data-ocid={`ajustes.profiles.send_button.${i + 1}`}
                    >
                      Mandar ao robô
                    </button>
                    <button
                      type="button"
                      className="aj-link aj-link-perigo"
                      onClick={() => remove(profile)}
                      aria-label={`Apagar o perfil ${profile.name}`}
                      data-ocid={`ajustes.profiles.delete_button.${i + 1}`}
                    >
                      Apagar
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <section className="aj-grupo">
        <header className="aj-grupo-topo">
          <h2>Valores de fábrica</h2>
        </header>
        <div className="aj-painel aj-painel-perigo">
          <p className="aj-painel-texto">
            Volta todos os parâmetros ao padrão do firmware. Os valores atuais
            se perdem se não estiverem num perfil.
          </p>
          <footer className="aj-rodape">
            <span>
              Manda <code>padrao</code> ao robô. Não grava sozinho.
            </span>
            <button
              type="button"
              className="aj-btn aj-btn-perigo"
              onClick={() => void ajustes.factory()}
              data-ocid="ajustes.factory_button"
            >
              Voltar ao padrão
            </button>
          </footer>
        </div>
      </section>
    </div>
  );
}
