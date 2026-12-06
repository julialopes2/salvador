import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { AuthLayout } from "@/components/sc/AuthLayout";
import { FieldError, Spinner, btn, inputCls } from "@/components/sc/ui";
import { useServiceSubmit } from "@/components/sc/useServiceSubmit";
import { authService } from "@/lib/services/auth";
import { passwordSchema } from "@/lib/itinerary-schema";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/redefinir-senha")({
  head: () => pageHead("Nova senha", "Defina uma nova senha para sua conta Salvador Connect."),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<boolean | null>(null);
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<string>();
  const { loading, error, run } = useServiceSubmit<null>();

  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    void supabase.auth.getSession().then(({ data }) => setReady(isRecovery || !!data.session));
    return () => sub.subscription.unsubscribe();
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const p = passwordSchema.safeParse(pw);
    if (!p.success) return setErr(p.error.issues[0]?.message);
    if (pw !== confirm) return setErr("As senhas não coincidem");
    setErr(undefined);
    void run(() => authService.updatePassword(p.data), () => navigate({ to: "/perfil", replace: true }));
  };

  return (
    <AuthLayout title="Criar nova senha" subtitle="Escolha uma senha com pelo menos 8 caracteres.">
      {ready === null ? (
        <Spinner className="text-primary" />
      ) : !ready ? (
        <p className="rounded-2xl bg-destructive-soft p-4 text-sm text-destructive">Link inválido ou expirado. Solicite uma nova recuperação de senha.</p>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <div>
            <label htmlFor="pw" className="mb-1.5 block text-sm font-semibold">Nova senha</label>
            <input id="pw" type="password" autoComplete="new-password" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} />
          </div>
          <div>
            <label htmlFor="pw2" className="mb-1.5 block text-sm font-semibold">Confirmar nova senha</label>
            <input id="pw2" type="password" autoComplete="new-password" className={inputCls} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            <FieldError msg={err} />
          </div>
          {error && <p role="alert" className="rounded-2xl bg-destructive-soft p-4 text-sm text-destructive">{error}</p>}
          <button type="submit" disabled={loading} className={`${btn.primary} w-full`}>{loading ? <Spinner /> : null} Salvar nova senha</button>
        </form>
      )}
    </AuthLayout>
  );
}
