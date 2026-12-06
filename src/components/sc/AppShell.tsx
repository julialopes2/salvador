import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { NAV_ITEMS } from "./nav";
import { displayName, useAuth } from "@/hooks/use-auth";

/** Layout comum: cabeçalho de vidro solar, menu desktop, barra inferior no celular. */
export function AppShell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  const { user, profile } = useAuth();
  const name = displayName(profile, user);
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-primary/10 bg-glass backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 md:h-20 md:px-8">
          <Logo />
          <div className="flex items-center gap-2">
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Menu principal">
              {NAV_ITEMS.map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  className="rounded-full px-2 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-surface hover:text-primary"
                  activeProps={{ className: "bg-surface !text-primary" }}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
            <Link
              to="/roteiro/novo"
              className="hidden items-center gap-1.5 rounded-full bg-gold px-4 py-2.5 text-sm font-bold text-gold-foreground shadow-1 transition hover:brightness-105 sm:inline-flex"
            >
              <Icon name="auto_awesome" filled /> Criar roteiro
            </Link>
            {user ? (
              <Link to="/perfil" aria-label={`Perfil de ${name}`} className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground ring-2 ring-background">
                {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="size-10 rounded-full object-cover" /> : name.charAt(0).toUpperCase()}
              </Link>
            ) : (
              <Link to="/login" className="inline-flex min-h-10 items-center gap-1 rounded-full bg-surface px-4 text-sm font-bold text-primary hover:bg-surface-high">
                <Icon name="login" /> Entrar
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className={`mx-auto px-4 pb-32 pt-6 md:px-8 lg:pb-16 ${wide ? "max-w-7xl" : "max-w-5xl"}`}>{children}</main>
      <BottomNav />
    </div>
  );
}

function BottomNav() {
  return (
    <nav
      aria-label="Navegação inferior"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-primary/10 bg-glass pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-xl grid-cols-6">
        {NAV_ITEMS.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-muted-foreground"
            activeProps={{ className: "!text-primary" }}
          >
            {({ isActive }) => (
              <>
                <Icon name={n.icon} filled={isActive} className="text-2xl" />
                {n.label}
              </>
            )}
          </Link>
        ))}
      </div>
    </nav>
  );
}
