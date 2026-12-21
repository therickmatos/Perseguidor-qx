import type { ReactNode, SVGProps } from "react";

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  size?: number;
}

export function Svg({
  size = 20,
  strokeWidth = 1.8,
  children,
  ...rest
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function IconAjustes(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </Svg>
  );
}

export function IconSensores(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 19v-6M9.67 19V6M14.33 19v-9M19 19v-4" />
    </Svg>
  );
}

export function IconPartida(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="13.5" r="7" />
      <path d="M12 13.5V10M10 3h4M18.5 6.5 20 5" />
    </Svg>
  );
}

export function IconTestes(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M13 3 6 13.5h5.5L10.5 21 18 10.5h-5.5L13 3Z" />
    </Svg>
  );
}

export function IconTerminal(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="4.5" width="18" height="15" rx="3" />
      <path d="m7.5 9.5 3 2.5-3 2.5M13 14.5h3.5" />
    </Svg>
  );
}

/** Seta para baixo; gire com className="rotate-180" quando aberto. */
export function IconChevron({
  size = 18,
  strokeWidth = 2,
  ...rest
}: IconProps) {
  return (
    <Svg size={size} strokeWidth={strokeWidth} {...rest}>
      <path d="m6 9 6 6 6-6" />
    </Svg>
  );
}

export function IconCheck({
  size = 13,
  strokeWidth = 2.6,
  ...rest
}: IconProps) {
  return (
    <Svg size={size} strokeWidth={strokeWidth} {...rest}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Svg>
  );
}

export function IconX({ size = 13, strokeWidth = 2.6, ...rest }: IconProps) {
  return (
    <Svg size={size} strokeWidth={strokeWidth} {...rest}>
      <path d="M7 7l10 10M17 7 7 17" />
    </Svg>
  );
}

export function IconInfo({ size = 16, strokeWidth = 2, ...rest }: IconProps) {
  return (
    <Svg size={size} strokeWidth={strokeWidth} {...rest}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.5v.01" />
    </Svg>
  );
}

export function IconWarning({
  size = 16,
  strokeWidth = 2,
  ...rest
}: IconProps) {
  return (
    <Svg size={size} strokeWidth={strokeWidth} {...rest}>
      <path d="M12 3.5 2.5 20h19L12 3.5ZM12 10v4.5M12 17.5v.01" />
    </Svg>
  );
}

export function IconLock({ size = 16, strokeWidth = 2, ...rest }: IconProps) {
  return (
    <Svg size={size} strokeWidth={strokeWidth} {...rest}>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </Svg>
  );
}

/** Tomada riscada do botão "Desconectar". */
export function IconDisconnect({ strokeWidth = 1.9, ...rest }: IconProps) {
  return (
    <Svg strokeWidth={strokeWidth} {...rest}>
      <path d="M9 3v4M15 3v4M6.5 7h11v3.5a5.5 5.5 0 0 1-11 0V7ZM12 16v5M3.5 3.5l17 17" />
    </Svg>
  );
}

export const TAB_ICONS = {
  ajustes: IconAjustes,
  sensores: IconSensores,
  partida: IconPartida,
  testes: IconTestes,
  terminal: IconTerminal,
} as const;

/** Sol (passar para o tema claro). */
export function IconSol({ strokeWidth = 1.9, ...rest }: IconProps) {
  return (
    <Svg strokeWidth={strokeWidth} {...rest}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </Svg>
  );
}

/** Lua (voltar ao tema escuro). */
export function IconLua({ strokeWidth = 1.9, ...rest }: IconProps) {
  return (
    <Svg strokeWidth={strokeWidth} {...rest}>
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    </Svg>
  );
}
