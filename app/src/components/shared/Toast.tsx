import { useSyncExternalStore } from "react";

const DURATION_MS = 2400;

let current: { id: number; text: string } | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function show(text: string) {
  clearTimeout(timer);
  current = { id: (current?.id ?? 0) + 1, text };
  emit();
  timer = setTimeout(() => {
    current = null;
    emit();
  }, DURATION_MS);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Aviso único do app: `const avisar = useToast(); avisar("Gravado no robô.")`. */
export function useToast(): (text: string) => void {
  return show;
}

/** Renderizado uma vez na raiz. */
export function ToastViewport() {
  const toast = useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
  return (
    <div aria-live="polite" aria-atomic="true">
      {toast && (
        <div key={toast.id} className="toast-rl" data-ocid="toast">
          {toast.text}
        </div>
      )}
    </div>
  );
}
