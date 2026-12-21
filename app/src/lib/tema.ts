import { useSyncExternalStore } from "react";

/**
 * Tema claro / escuro. O escuro é o padrão; a escolha fica no navegador
 * (localStorage "tema") e vai para `<html data-tema="claro">`. Um script no
 * index.html aplica o tema salvo antes da primeira pintura, para não piscar.
 */
export type Tema = "escuro" | "claro";

const CHAVE = "tema";
const COR_BARRA: Record<Tema, string> = {
  escuro: "#0d1015",
  claro: "#f5f6f8",
};
const ouvintes = new Set<() => void>();

function lerTema(): Tema {
  return document.documentElement.dataset.tema === "claro" ? "claro" : "escuro";
}

function aplicar(tema: Tema) {
  const raiz = document.documentElement;
  if (tema === "claro") raiz.dataset.tema = "claro";
  else delete raiz.dataset.tema;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", COR_BARRA[tema]);
  document
    .querySelector('meta[name="color-scheme"]')
    ?.setAttribute("content", tema === "claro" ? "light" : "dark");
}

export function definirTema(tema: Tema) {
  aplicar(tema);
  try {
    localStorage.setItem(CHAVE, tema);
  } catch {
    // navegador sem armazenamento (aba anônima, página embutida): vale só agora
  }
  for (const avisar of ouvintes) avisar();
}

function assinar(avisar: () => void) {
  ouvintes.add(avisar);
  const outraAba = (e: StorageEvent) => {
    if (e.key !== CHAVE) return;
    aplicar(e.newValue === "claro" ? "claro" : "escuro");
    avisar();
  };
  window.addEventListener("storage", outraAba);
  return () => {
    ouvintes.delete(avisar);
    window.removeEventListener("storage", outraAba);
  };
}

export function useTema() {
  const tema = useSyncExternalStore(assinar, lerTema, () => "escuro" as Tema);
  const alternar = () => definirTema(tema === "claro" ? "escuro" : "claro");
  return { tema, alternar };
}
