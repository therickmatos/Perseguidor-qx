import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// base "./": o mesmo build serve na raiz (vite preview) e em
// https://<usuario>.github.io/Perseguidor-qx/ (GitHub Pages).
export default defineConfig({
  base: "./",
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: { sourcemap: false },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
