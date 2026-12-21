import { IconLua, IconSol } from "@/components/shared/Icons";
import { useTema } from "@/lib/tema";
import { cn } from "@/lib/utils";

/**
 * Botão do canto superior direito que troca entre o tema escuro e o claro:
 * mostra o sol no escuro (vai para o claro) e a lua no claro (volta ao escuro).
 */
export function TemaBotao({ className }: { className?: string }) {
  const { tema, alternar } = useTema();
  const claro = tema === "claro";
  const rotulo = claro ? "Usar tema escuro" : "Usar tema claro";
  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={rotulo}
      title={rotulo}
      className={cn("tema-botao", className)}
      data-ocid="tema.toggle"
    >
      {claro ? <IconLua size={18} /> : <IconSol size={19} />}
    </button>
  );
}
