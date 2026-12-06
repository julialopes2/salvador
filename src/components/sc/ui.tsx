import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-3xl border border-border bg-card p-5 shadow-1 md:p-6", className)}>{children}</div>;
}

export function Badge({ tone = "primary", icon, children }: { tone?: "primary" | "secondary" | "gold" | "muted" | "danger"; icon?: string; children: ReactNode }) {
  const tones = {
    primary: "bg-primary-soft text-primary-deep",
    secondary: "bg-secondary-soft text-secondary-soft-foreground",
    gold: "bg-gold-soft text-gold-soft-foreground",
    muted: "bg-surface text-muted-foreground",
    danger: "bg-destructive-soft text-destructive",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide", tones[tone])}>
      {icon && <Icon name={icon} className="text-sm" />}
      {children}
    </span>
  );
}

/** Aviso padrão de funcionalidade que aguarda integração. */
export function PendingNotice({ title = "Aguardando integração", children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div role="note" className={cn("flex gap-3 rounded-2xl border border-gold/40 bg-gold-soft/60 p-4 text-sm text-gold-soft-foreground", className)}>
      <Icon name="construction" className="mt-0.5 text-xl" />
      <div>
        <p className="font-bold">{title}</p>
        <div className="mt-0.5 leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

export function PageTitle({ eyebrow, title, subtitle, back }: { eyebrow?: string; title: string; subtitle?: string; back?: { to: string; label: string } }) {
  return (
    <div className="mb-6">
      {back && (
        <Link to={back.to} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          <Icon name="arrow_back" /> {back.label}
        </Link>
      )}
      {eyebrow && <p className="text-xs font-bold uppercase tracking-widest text-secondary-deep">{eyebrow}</p>}
      <h1 className="mt-1 text-[28px] font-extrabold leading-9 tracking-tight text-foreground md:text-4xl md:leading-[44px]">{title}</h1>
      {subtitle && <p className="mt-2 max-w-2xl text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

export const btn = {
  primary:
    "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground shadow-2 transition hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-50",
  secondary:
    "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-secondary-deep px-6 font-bold text-secondary-foreground transition hover:brightness-110 disabled:opacity-50",
  gold: "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-gold px-6 font-bold text-gold-foreground shadow-2 transition hover:brightness-105",
  ghost:
    "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-surface px-6 font-bold text-primary transition hover:bg-surface-high",
};

export function Chip({ active, onClick, children, icon }: { active: boolean; onClick: () => void; children: ReactNode; icon?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface-low text-foreground hover:bg-surface",
      )}
    >
      {icon && <Icon name={icon} />}
      {children}
      {active && <Icon name="check" className="text-base" />}
    </button>
  );
}

export function FieldError({ msg }: { msg?: string | undefined }) {
  if (!msg) return null;
  return (
    <p role="alert" className="mt-1.5 flex items-center gap-1 text-sm font-medium text-destructive">
      <Icon name="error" className="text-base" /> {msg}
    </p>
  );
}

export const inputCls =
  "h-[52px] w-full rounded-2xl border border-input bg-card px-4 text-foreground outline-hidden transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-3 focus:ring-primary/15 aria-[invalid=true]:border-destructive";

export function Spinner({ className }: { className?: string }) {
  return <span className={cn("inline-block size-5 animate-spin rounded-full border-2 border-current border-r-transparent", className)} aria-hidden="true" />;
}

export function DemoDataNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
      <Icon name="info" className="text-base" />
      <span>{children}</span>
    </p>
  );
}
