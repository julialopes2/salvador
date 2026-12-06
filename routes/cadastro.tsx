import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { AuthLayout } from "@/components/sc/AuthLayout";
import { FieldError, Spinner, btn, inputCls } from "@/components/sc/ui";
import { useServiceSubmit } from "@/components/sc/useServiceSubmit";
import { authService } from "@/lib/services/auth";
import { emailSchema, passwordSchema } from "@/lib/itinerary-schema";
import { redirectSearch } from "@/lib/search";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/cadastro")({
  validateSearch: redirectSearch,
  head: () => pageHead("Criar cadastro", "Crie sua conta para desbloquear e salvar roteiros personalizados em Salvador."),
  component: SignUp,
});

const schema = z
  .object({
    name: z.string().trim().min(2, "Informe seu nome").max(80),
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
    terms: z.literal(true, { message: "Aceite os termos para continuar" }),
  })
  .refine((v) => v.password === v.confirm, { message: "As senhas não coincidem", path: ["confirm"] });

function SignUp() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", terms: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { loading, error, run } = useServiceSubmit<{ needsConfirmation: boolean }>();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const p = schema.safeParse(form);
    if (!p.success) {
      setErrors(Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    void run(
      () => authService.signUp({ ...p.data, redirectPath: redirect ?? "/inicio" }),
      (r) => (r.needsConfirmation ? setSentTo(p.data.email) : navigate({ to: redirect ?? "/inicio", replace: true })),
    );
  };

  const field = (id: "name" | "email" | "password" | "confirm", label: string, type: string, auto: string) => (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <input id={id} type={type} autoComplete={auto} className={inputCls} aria-invalid={!!errors[id]} value={form[id]} onChange={(e) => setForm({ ...form, [id]: e.target.value })} />
      <FieldError msg={errors[id]} />
    </div>
  );

  return (
    <AuthLayout title="Criar cadastro" subtitle="O cadastro só é pedido para desbloquear e salvar roteiros. As informações de segurança são gratuitas e abertas.">
      {sentTo ? (
        <div className="space-y-4">
          <p className="rounded-2xl bg-secondary-soft p-4 text-secondary-soft-foreground">
            Enviamos um link de confirmação para <b>{sentTo}</b>. Abra o e-mail e clique no link para ativar sua conta. Suas preferências de roteiro continuam guardadas neste navegador.
          </p>
          <Link to="/login" search={redirect ? { redirect } : {}} className={`${btn.primary} w-full`}>Já confirmei — entrar</Link>
        </div>
      ) : (
      <form onSubmit={submit} noValidate className="space-y-4">
        {field("name", "Nome", "text", "name")}
        {field("email", "E-mail", "email", "email")}
        {field("password", "Senha (mínimo 8 caracteres)", "password", "new-password")}
        {field("confirm", "Confirmar senha", "password", "new-password")}
        <div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 size-5 accent-primary" checked={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.checked })} />
            Li e aceito os termos de uso e a política de privacidade.
          </label>
          <FieldError msg={errors["terms"]} />
        </div>
        {error && <p role="alert" className="rounded-2xl bg-destructive-soft p-4 text-sm font-medium text-destructive">{error}</p>}
        <button type="submit" disabled={loading} className={`${btn.primary} w-full`}>{loading ? <Spinner /> : null} Criar conta</button>
        <p className="text-center text-sm text-muted-foreground">Já tem conta? <Link to="/login" search={redirect ? { redirect } : {}} className="font-bold text-primary hover:underline">Entrar</Link></p>
      </form>
      )}
    </AuthLayout>
  );
}
