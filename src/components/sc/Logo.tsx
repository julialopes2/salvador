import { Link } from "@tanstack/react-router";

export function LogoMark({ className = "size-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <path d="M32 12l16 6v12c0 11-7 19-16 22-9-3-16-11-16-22V18z" className="fill-background" />
      <path d="M22 36c4-3 8-3 10 0s6 3 10 0" className="stroke-secondary" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <circle cx="32" cy="26" r="4" className="fill-gold" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link to="/inicio" className="flex min-w-0 items-center gap-2.5" aria-label="Salvador Connect — início">
      <LogoMark className="size-10 shrink-0" />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[17px] font-extrabold tracking-tight text-foreground">Salvador Connect</span>
        </div>
        <span className="block truncate text-xs text-muted-foreground">Explore com mais confiança</span>
      </div>
    </Link>
  );
}
