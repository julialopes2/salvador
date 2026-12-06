import { Icon } from "./Icon";

export function EmergencyStrip() {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-full border border-border bg-surface px-4 py-2.5 sm:flex sm:justify-between">
      <div className="flex min-w-0 items-center gap-2">
        <span className="relative flex size-2.5 shrink-0">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-secondary opacity-60" />
          <span className="relative inline-flex size-2.5 rounded-full bg-secondary-deep" />
        </span>
        <span className="truncate text-sm font-semibold">Contatos de emergência</span>
      </div>
      <div className="flex shrink-0 gap-2">
        <a href="tel:190" aria-label="Ligar para a Polícia Militar 190" className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1.5 text-xs font-bold text-primary shadow-1">
          <Icon name="local_police" /> 190
        </a>
        <a href="tel:192" aria-label="Ligar para o SAMU 192" className="inline-flex items-center gap-1 rounded-full bg-destructive-soft px-3 py-1.5 text-xs font-bold text-destructive">
          <Icon name="emergency" /> 192
        </a>
      </div>
    </section>
  );
}
