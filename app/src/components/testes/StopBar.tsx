interface StopBarProps {
  text: string;
  onStop: () => void;
}

/** Barra do PARAR: acima das abas no celular, no pé da coluna no desktop. */
export function StopBar({ text, onStop }: StopBarProps) {
  return (
    <>
      <div aria-hidden="true" className="h-[69px] flex-none md:hidden" />
      <div className="fixed inset-x-0 bottom-[calc(74px+env(safe-area-inset-bottom))] z-30 border-t border-linha bg-fundo px-4 pt-2.5 pb-3 md:sticky md:inset-x-auto md:bottom-0 md:-mx-4 md:mt-auto md:-mb-4">
        <button
          type="button"
          onClick={onStop}
          className="mx-auto flex h-[58px] w-full max-w-[688px] cursor-pointer items-center justify-center gap-3 rounded-[14px] border-0 bg-parar text-parar-txt shadow-parar transition-colors duration-150 hover:bg-parar-hover active:scale-[0.99] md:max-w-none"
          data-ocid="testes.stop_button"
        >
          <span className="h-3.5 w-3.5 flex-none rounded-[3px] bg-parar-txt" />
          <span className="stretch-120 text-[19px] font-extrabold tracking-[0.14em]">
            PARAR
          </span>
          <span className="min-w-0 truncate text-[13px] font-medium opacity-[0.92]">
            {text}
          </span>
        </button>
      </div>
    </>
  );
}
