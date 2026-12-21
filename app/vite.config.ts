import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { defineConfig } from "vitest/config";

// base "./": o mesmo build serve na raiz (vite preview) e em
// https://<usuario>.github.io/Perseguidor-qx/ (GitHub Pages).
//
// "npm run build:arquivo" (modo "arquivo") junta tudo num HTML só, em
// dist-arquivo/robos-de-linha.html, que abre com dois cliques e sem
// internet: aberto do disco, o Chrome não carrega os scripts separados.
export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: mode === "arquivo" ? [react(), viteSingleFile()] : [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build:
    mode === "arquivo"
      ? { sourcemap: false, outDir: "dist-arquivo", emptyOutDir: true }
      : { sourcemap: false },
  test: {
    include: ["src/**/*.test.ts"],
  },
}));
