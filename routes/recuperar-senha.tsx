import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { AuthLayout } from "@/components/sc/AuthLayout";
import { FieldError, Spinner, btn, inputCls } from "@/components/sc/ui";
import { useServiceSubmit } from "@/components/sc/useServiceSubmit";
import { authService } from "@/lib/services/auth";
import { emailSchema } from "@/lib/itinerary-schema";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/recuperar-senha")({
  head: () => pageHead("Recuperar senha", "Receba um link para criar uma nova senha na sua conta Salvador Connect."),
  component: Recover,
});

function Recover() {
  const [email, setEmail] = useState("");
  const [err, setErr] = useState<string>();
  const [sent, setSent] = useState(false);
  const { loading, error, run } = useServiceSubmit<null>();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const p = emailSchema.safeParse(email);
    if (!p.success) return setErr(p.error.issues[0]?.message);
    setErr(undefined);
    void run(() => authService.requestPasswordReset(p.data), () => setSent(true));
  };

  return (
    <AuthLayout title="Recuperar senha" subtitle="Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha.">
      {sent ? (
        <p className="rounded-2xl bg-secondary-soft p-4 text-secondary-soft-foreground">Se o e-mail estiver cadastrado, você receberá o link em instantes.</p>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">E-mail</label>
            <input id="email" type="email" autoComplete="email" className={inputCls} aria-invalid={!!err} value={email} onChange={(e) => setEmail(e.target.value)} />
            <FieldError msg={err} />
          </div>
          {error && <p role="alert" className="rounded-2xl bg-destructive-soft p-4 text-sm font-medium text-destructive">{error}</p>}
          <button type="submit" disabled={loading} className={`${btn.primary} w-full`}>{loading ? <Spinner /> : null} Enviar link</button>
        </form>
      )}
      <p className="mt-4 text-center text-sm"><Link to="/login" className="font-bold text-primary hover:underline">Voltar para o login</Link></p>
    </AuthLayout>
  );
}
