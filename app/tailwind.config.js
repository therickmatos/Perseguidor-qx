import typography from "@tailwindcss/typography";
import containerQueries from "@tailwindcss/container-queries";
import animate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "media",
  content: ["index.html", "src/**/*.{js,ts,jsx,tsx,html,css}"],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      screens: {
        trio: "900px",
      },
      colors: {
        fundo: "oklch(var(--fundo) / <alpha-value>)",
        cartao: "oklch(var(--cartao) / <alpha-value>)",
        linha: "oklch(var(--linha) / <alpha-value>)",
        campo: {
          DEFAULT: "oklch(var(--campo) / <alpha-value>)",
          hover: "oklch(var(--campo-hover) / <alpha-value>)",
        },
        borda: {
          DEFAULT: "oklch(var(--borda) / <alpha-value>)",
          forte: "oklch(var(--borda-forte) / <alpha-value>)",
        },
        fraco: "oklch(var(--fraco) / <alpha-value>)",
        texto: {
          DEFAULT: "oklch(var(--texto) / <alpha-value>)",
          2: "oklch(var(--texto-2) / <alpha-value>)",
        },
        painel: "oklch(var(--painel) / <alpha-value>)",
        "barra-nav": "oklch(var(--barra-nav) / <alpha-value>)",
        console: "oklch(var(--console) / <alpha-value>)",
        primario: {
          DEFAULT: "oklch(var(--primario) / <alpha-value>)",
          txt: "oklch(var(--primario-txt) / <alpha-value>)",
          hover: "oklch(var(--primario-hover) / <alpha-value>)",
          claro: "oklch(var(--primario-claro) / <alpha-value>)",
        },
        pilula: "var(--pilula)",
        ok: {
          DEFAULT: "oklch(var(--ok) / <alpha-value>)",
          txt: "oklch(var(--ok-txt) / <alpha-value>)",
          fundo: "var(--ok-fundo)",
          borda: "var(--ok-borda)",
        },
        alerta: {
          DEFAULT: "oklch(var(--alerta) / <alpha-value>)",
          txt: "oklch(var(--alerta-txt) / <alpha-value>)",
          fundo: "var(--alerta-fundo)",
          borda: "var(--alerta-borda)",
        },
        perigo: {
          DEFAULT: "oklch(var(--perigo) / <alpha-value>)",
          txt: "oklch(var(--perigo-txt) / <alpha-value>)",
          fundo: "var(--perigo-fundo)",
          borda: "var(--perigo-borda)",
        },
        "c-erro": {
          DEFAULT: "oklch(var(--c-erro) / <alpha-value>)",
          anel: "var(--c-erro-anel)",
        },
        "c-esq": "oklch(var(--c-esq) / <alpha-value>)",
        "c-dir": "oklch(var(--c-dir) / <alpha-value>)",
        "c-sem": "var(--c-sem)",
        barra: {
          on: "oklch(var(--barra-on) / <alpha-value>)",
          off: "oklch(var(--barra-off) / <alpha-value>)",
        },
        robo: {
          saturn: "oklch(var(--robo-saturn) / <alpha-value>)",
          dreamcast: "oklch(var(--robo-dreamcast) / <alpha-value>)",
          qx: "oklch(var(--robo-qx) / <alpha-value>)",
        },
        parar: {
          DEFAULT: "oklch(var(--parar) / <alpha-value>)",
          hover: "oklch(var(--parar-hover) / <alpha-value>)",
          txt: "oklch(var(--parar-txt) / <alpha-value>)",
        },
        border: "oklch(var(--border) / <alpha-value>)",
        input: "oklch(var(--input) / <alpha-value>)",
        ring: "oklch(var(--ring) / <alpha-value>)",
        background: "oklch(var(--background) / <alpha-value>)",
        foreground: "oklch(var(--foreground) / <alpha-value>)",
        primary: {
          DEFAULT: "oklch(var(--primary) / <alpha-value>)",
          foreground: "oklch(var(--primary-foreground) / <alpha-value>)",
        },
        secondary: {
          DEFAULT: "oklch(var(--secondary) / <alpha-value>)",
          foreground: "oklch(var(--secondary-foreground) / <alpha-value>)",
        },
        destructive: {
          DEFAULT: "oklch(var(--destructive) / <alpha-value>)",
          foreground: "oklch(var(--destructive-foreground) / <alpha-value>)",
        },
        muted: {
          DEFAULT: "oklch(var(--muted) / <alpha-value>)",
          foreground: "oklch(var(--muted-foreground) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "oklch(var(--accent) / <alpha-value>)",
          foreground: "oklch(var(--accent-foreground) / <alpha-value>)",
        },
        popover: {
          DEFAULT: "oklch(var(--popover) / <alpha-value>)",
          foreground: "oklch(var(--popover-foreground) / <alpha-value>)",
        },
        card: {
          DEFAULT: "oklch(var(--card) / <alpha-value>)",
          foreground: "oklch(var(--card-foreground) / <alpha-value>)",
        },
        chart: {
          1: "oklch(var(--chart-1) / <alpha-value>)",
          2: "oklch(var(--chart-2) / <alpha-value>)",
          3: "oklch(var(--chart-3) / <alpha-value>)",
          4: "oklch(var(--chart-4) / <alpha-value>)",
          5: "oklch(var(--chart-5) / <alpha-value>)",
        },
        success: {
          DEFAULT: "oklch(var(--success) / <alpha-value>)",
          foreground: "oklch(var(--success-foreground) / <alpha-value>)",
        },
        warning: {
          DEFAULT: "oklch(var(--warning) / <alpha-value>)",
          foreground: "oklch(var(--warning-foreground) / <alpha-value>)",
        },
        sidebar: {
          DEFAULT: "oklch(var(--sidebar) / <alpha-value>)",
          foreground: "oklch(var(--sidebar-foreground) / <alpha-value>)",
          primary: "oklch(var(--sidebar-primary) / <alpha-value>)",
          "primary-foreground": "oklch(var(--sidebar-primary-foreground) / <alpha-value>)",
          accent: "oklch(var(--sidebar-accent) / <alpha-value>)",
          "accent-foreground": "oklch(var(--sidebar-accent-foreground) / <alpha-value>)",
          border: "oklch(var(--sidebar-border) / <alpha-value>)",
          ring: "oklch(var(--sidebar-ring) / <alpha-value>)",
        },
      },
      fontFamily: {
        sans: ["var(--font-body)", "sans-serif"],
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        cartao: "18px",
        "cartao-lg": "20px",
        bloco: "12px",
        toast: "14px",
      },
      boxShadow: {
        xs: "0 1px 2px 0 rgba(0,0,0,0.05)",
        subtle: "0 0 0 1px oklch(var(--linha))",
        parar: "var(--sombra-parar)",
        pendente: "var(--sombra-pendente)",
        toast: "var(--sombra-toast)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "caret-blink": {
          "0%,70%,100%": { opacity: "1" },
          "20%,50%": { opacity: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "caret-blink": "caret-blink 1.25s ease-out infinite",
        pulso: "pulso 2s ease-out infinite",
        pisca: "pisca 1s ease-in-out infinite",
        "toast-entra": "toast-entra 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)",
      },
    },
  },
  plugins: [typography, containerQueries, animate],
};
