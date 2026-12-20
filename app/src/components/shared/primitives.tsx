import { cn } from "@/lib/utils";
import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLElement> {
  /** padding de 14px (cartão de resumo no celular). */
  compact?: boolean;
  /** sem padding (cartão de grupo, que tem botão de abrir). */
  flush?: boolean;
}

/** Cartão do design: radius 18, borda de 1px, sem sombra. */
export function Card({ compact, flush, className, ...rest }: CardProps) {
  return (
    <section
      className={cn(
        "cartao",
        compact && "cartao-compacto",
        flush && "p-0",
        className,
      )}
      {...rest}
    />
  );
}

/** Título de seção dentro de um cartão. */
export function CardTitle({
  className,
  ...rest
}: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("tit-secao m-0", className)} {...rest} />;
}

/** Texto de apoio (13px, fraco). */
export function Hint({
  className,
  ...rest
}: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("dica m-0", className)} {...rest} />;
}

/** Micro-rótulo mono em caixa alta. */
export function MicroLabel({
  className,
  ...rest
}: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("rot block", className)} {...rest} />;
}

const TILE_TONES = {
  normal: "",
  ok: "bloco-ok",
  alerta:
    "border border-alerta-borda bg-alerta-fundo [&_.bloco-sub]:text-texto-2 [&_.bloco-val]:text-alerta-txt [&_.rot]:text-alerta-txt",
} as const;

interface TileProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  label: string;
  value?: ReactNode;
  sub?: ReactNode;
  tone?: keyof typeof TILE_TONES;
  /** Conteúdo livre no lugar de value/sub. */
  children?: ReactNode;
}

/** Bloco de número: rótulo + valor mono + linha de apoio. */
export function Tile({
  label,
  value,
  sub,
  tone = "normal",
  className,
  children,
  ...rest
}: TileProps) {
  return (
    <div className={cn("bloco", TILE_TONES[tone], className)} {...rest}>
      <MicroLabel>{label}</MicroLabel>
      {value !== undefined && <div className="bloco-val">{value}</div>}
      {sub !== undefined && <div className="bloco-sub">{sub}</div>}
      {children}
    </div>
  );
}

const PILL_VARIANTS = {
  normal: "",
  ok: "selo-ok",
  primario: "selo-primario",
} as const;

interface PillProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: keyof typeof PILL_VARIANTS;
}

/** Pílula de 28px (suporte do navegador, estado). */
export function Pill({ variant = "normal", className, ...rest }: PillProps) {
  return (
    <span className={cn("selo", PILL_VARIANTS[variant], className)} {...rest} />
  );
}
