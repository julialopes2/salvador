import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { AuthLayout } from "@/components/sc/AuthLayout";
import { FieldError, Spinner, btn, inputCls } from "@/components/sc/ui";
import { useServiceSubmit } from "@/components/sc/useServiceSubmit";
import { authService } from "@/lib/services/auth";
import { emailSchema } from "@/lib/itinerary-schema";
import { redirectSearch } from "@/lib/search";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/login")({
  validateSearch: redirectSearch,
  head: () => pageHead("Entrar", "Acesse sua conta Salvador Connect para desbloquear e salvar roteiros."),
  component: Login,
});

const schema = z.object({ email: emailSchema, password: z.string().min(1, "Informe sua senha") });

function Login() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { loading, error, run } = useServiceSubmit<null>();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const p = schema.safeParse(form);
    if (!p.success) {
      setErrors(Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    void run(() => authService.signIn(p.data), () => navigate({ to: redirect ?? "/inicio", replace: true }));
  };

  return (
    <AuthLayout title="Entrar" subtitle="Necessário apenas para desbloquear e salvar roteiros personalizados.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">E-mail</label>
          <input id="email" type="email" autoComplete="email" className={inputCls} aria-invalid={!!errors["email"]} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <FieldError msg={errors["email"]} />
        </div>
        <div>
          <div className="mb-1.5 flex justify-between"><label htmlFor="password" className="text-sm font-semibold">Senha</label><Link to="/recuperar-senha" className="text-sm font-semibold text-primary hover:underline">Esqueci minha senha</Link></div>
          <input id="password" type="password" autoComplete="current-password" className={inputCls} aria-invalid={!!errors["password"]} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <FieldError msg={errors["password"]} />
        </div>
        {error && <p role="alert" className="rounded-2xl bg-destructive-soft p-4 text-sm font-medium text-destructive">{error}</p>}
        <button type="submit" disabled={loading} className={`${btn.primary} w-full`}>{loading ? <Spinner /> : null} Entrar</button>
        <p className="text-center text-sm text-muted-foreground">Não tem conta? <Link to="/cadastro" search={redirect ? { redirect } : {}} className="font-bold text-primary hover:underline">Criar cadastro</Link></p>
      </form>
    </AuthLayout>
  );
}
