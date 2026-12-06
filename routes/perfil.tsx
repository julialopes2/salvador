import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { AppShell } from "@/components/sc/AppShell";
import { Icon } from "@/components/sc/Icon";
import { Card, FieldError, PageTitle, Spinner, btn, inputCls } from "@/components/sc/ui";
import { useServiceSubmit } from "@/components/sc/useServiceSubmit";
import { displayName, useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { authService } from "@/lib/services/auth";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/perfil")({
  head: () => pageHead("Perfil", "Sua conta, roteiros e preferências no Salvador Connect."),
  component: Profile,
});

const LINKS = [
  { to: "/roteiros", icon: "bookmarks", label: "Meus roteiros salvos" },
  { to: "/roteiro/novo", icon: "auto_awesome", label: "Criar novo roteiro" },
  { to: "/mapa", icon: "map", label: "Mapa de riscos" },
  { to: "/explorar", icon: "explore", label: "Explorar locais" },
] as const;

const schema = z.object({
  full_name: z.string().trim().min(2, "Informe seu nome").max(80, "Máximo de 80 caracteres"),
  preferred_language: z.enum(["pt-BR", "en", "es"]),
});

function Profile() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ full_name: "", preferred_language: "pt-BR" });
  const [err, setErr] = useState<string>();
  const { loading: saving, error, run } = useServiceSubmit<null>();

  useEffect(() => {
    if (profile) setForm({ full_name: profile.full_name ?? "", preferred_language: profile.preferred_language });
  }, [profile]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const p = schema.safeParse(form);
    if (!p.success) return setErr(p.error.issues[0]?.message);
    setErr(undefined);
    if (!user) return;
    void run(() => authService.updateProfile(user.id, p.data), () => {
      void refreshProfile();
      toast.success("Perfil atualizado");
    });
  };

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/inicio", replace: true });
  };

  return (
    <AppShell>
      <PageTitle title="Perfil" subtitle={user ? user.email ?? "" : "Você está navegando como visitante."} />
      {loading ? (
        <Card className="flex items-center gap-3"><Spinner className="text-primary" /> Carregando…</Card>
      ) : user ? (
        <Card>
          <div className="mb-5 flex items-center gap-4">
            <span className="grid size-16 place-items-center rounded-full bg-primary text-2xl font-bold text-primary-foreground">{displayName(profile, user).charAt(0).toUpperCase()}</span>
            <div className="min-w-0"><h2 className="truncate text-xl font-bold">{displayName(profile, user)}</h2><p className="truncate text-sm text-muted-foreground">{user.email}</p></div>
          </div>
          <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="full_name" className="mb-1.5 block text-sm font-semibold">Nome</label>
              <input id="full_name" className={inputCls} aria-invalid={!!err} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              <FieldError msg={err} />
            </div>
            <div>
              <label htmlFor="lang" className="mb-1.5 block text-sm font-semibold">Idioma preferido</label>
              <select id="lang" className={inputCls} value={form.preferred_language} onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}>
                <option value="pt-BR">Português (Brasil)</option>
                <option value="en">English</option>
                <option value="es">Español</option>
              </select>
            </div>
            {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
            <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row">
              <button type="submit" disabled={saving} className={btn.primary}>{saving ? <Spinner /> : null} Salvar perfil</button>
              <Link to="/recuperar-senha" className={btn.ghost}>Alterar senha</Link>
              <button type="button" onClick={() => void signOut()} className={`${btn.ghost} sm:ml-auto`}><Icon name="logout" /> Sair</button>
            </div>
          </form>
        </Card>
      ) : (
        <Card className="text-center">
          <span className="mx-auto grid size-20 place-items-center rounded-full bg-surface text-primary"><Icon name="person" className="text-5xl" /></span>
          <h2 className="mt-3 text-xl font-bold">Visitante</h2>
          <p className="text-sm text-muted-foreground">Entre para desbloquear e salvar roteiros. As informações de segurança são abertas a todos.</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link to="/login" className={btn.primary}>Entrar</Link>
            <Link to="/cadastro" className={btn.ghost}>Criar cadastro</Link>
          </div>
        </Card>
      )}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {LINKS.map((l) => (
          <Link key={l.to} to={l.to} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-card p-4 shadow-1 transition hover:shadow-2">
            <Icon name={l.icon} className="text-primary" /> <span className="font-semibold">{l.label}</span> <Icon name="chevron_right" />
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
