import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { createItineraryDraft, generateItineraryPreview } from "@/lib/itinerary.functions";
import { track } from "@/lib/analytics";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/sc/AppShell";
import { Icon } from "@/components/sc/Icon";
import { Card, PageTitle, Spinner, btn } from "@/components/sc/ui";
import { draftStore, itineraryService } from "@/lib/services/itinerary";
import type { ItineraryPreferences } from "@/lib/itinerary-schema";
import { formatBRL, ITINERARY_PRICE_CENTS } from "@/lib/services/payments";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/roteiro/previa")({
  head: () => pageHead("Prévia do roteiro", "Confira o resumo do seu roteiro personalizado antes de desbloquear."),
  component: Preview,
});

function Preview() {
  const [prefs, setPrefs] = useState<ItineraryPreferences | null | undefined>(undefined);
  const [status, setStatus] = useState<"loading" | "pending" | "error" | "ready">("pending");
  const [msg, setMsg] = useState("");
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const generate = useServerFn(generateItineraryPreview);
  const [preview, setPreview] = useState<{day:number;title:string}[]>([]);
  const createDraft = useServerFn(createItineraryDraft);
  const [save, setSave] = useState<{ state: "idle" | "saving" | "saved" | "error"; id?: string; msg?: string }>({ state: "idle" });

  // Após login/cadastro, associa as preferências guardadas à conta.
  useEffect(() => {
    if (authLoading || !user || !prefs) return;
    const existing = draftStore.savedFor(user.id);
    if (existing) return setSave({ state: "saved", id: existing });
    let cancelled = false;
    setSave({ state: "saving" });
    (async () => {
      const r = await itineraryService.savePreferences(user.id, prefs);
      if (!r.ok) throw new Error(r.message);
      const it = await createDraft({ data: { preferencesId: r.data.id } });
      if (cancelled) return;
      draftStore.markSaved(user.id, it.id);
      setSave({ state: "saved", id: it.id });
    })().catch(() => !cancelled && setSave({ state: "error", msg: "Não foi possível salvar suas preferências na conta. Tente novamente." }));
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, prefs, createDraft]);

  useEffect(() => {
    const d = draftStore.load();
    setPrefs(d);
    if (!d) return;
    void track("preview_viewed");

  }, []);

  async function runGeneration() {
    if (!save.id || status === "loading") return;
    setStatus("loading"); setMsg("");
    try {
      const result = await generate({data:{itineraryId:save.id}});
      if (!result.ok) {setMsg(result.message);setStatus("error");return;}
      setPreview(result.preview);setStatus("ready");
    } catch {setMsg("Não foi possível gerar a prévia. Verifique a conexão e tente novamente.");setStatus("error");}
  }

  if (prefs === undefined) return <AppShell><div className="grid place-items-center py-24"><Spinner className="size-8 text-primary" /></div></AppShell>;
  if (prefs === null)
    return (
      <AppShell>
        <PageTitle title="Nenhuma preferência encontrada" subtitle="Preencha suas preferências para gerar a prévia do roteiro." />
        <Link to="/roteiro/novo" className={btn.primary}>Preencher preferências</Link>
      </AppShell>
    );

  const summary = [
    ["calendar_month", `${new Date(prefs.startDate + "T12:00:00").toLocaleDateString("pt-BR")} · ${prefs.days} ${prefs.days === 1 ? "dia" : "dias"}`],
    ["group", `${prefs.travelers} ${prefs.travelers === 1 ? "viajante" : "viajantes"} · ${prefs.profile}`],
    ["payments", prefs.budget.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })],
    ["interests", prefs.interests.join(", ")],
    ["restaurant", prefs.foods.join(", ")],
    ["schedule", prefs.periods.join(", ")],
    ["directions_bus", prefs.transports.join(", ")],
  ] as const;

  return (
    <AppShell>
      <PageTitle eyebrow="Passo 2 de 3 · Prévia" title="Prévia do seu roteiro" back={{ to: "/roteiro/novo", label: "Editar preferências" }} />
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {status === "loading" && (
            <Card className="flex items-center gap-3"><Spinner className="text-primary" /> Gerando prévia…</Card>
          )}
          {status === "ready" ? (
            <Card><h2 className="mb-3 text-lg font-bold">Destaques do roteiro personalizado</h2>
              <ul className="space-y-2">{preview.map(d=><li key={d.day}><b>Dia {d.day}</b> — {d.title}</li>)}</ul>
              <p className="mt-3 text-xs text-muted-foreground">Sugestões geradas por IA ou planejamento local; confirme horários, preços e condições locais. O roteiro detalhado está reservado ao pagamento.</p>
            </Card>
          ) : status !== "loading" && (
            <Card>
              <h2 className="text-lg font-bold">Gerar prévia personalizada</h2>
              <p className="mt-2 text-sm text-muted-foreground">{user ? "Gere os destaques gratuitamente antes de comprar." : "Entre na sua conta para gerar a prévia gratuitamente."} As preferências de viagem selecionadas serão enviadas ao Gemini (Google), que pode usá-las para melhorar seus serviços no plano gratuito. Não inclua informações pessoais ou sensíveis.</p>
              {status === "error" && <p role="alert" className="mt-3 text-sm text-destructive">{msg}</p>}
              {user && <button type="button" disabled={save.state !== "saved"} onClick={() => void runGeneration()} className={`${btn.gold} mt-4 w-full`}><Icon name="auto_awesome"/> {status === "error" ? "Tentar novamente" : "Gerar prévia gratuita"}</button>}
            </Card>
          )}
          <Card>
            <h2 className="mb-3 text-lg font-bold">Resumo das preferências</h2>
            <ul className="space-y-3">
              {summary.map(([icon, text]) => (
                <li key={icon} className="flex items-start gap-3 text-sm"><Icon name={icon} className="text-primary" /> <span>{text}</span></li>
              ))}
            </ul>
          </Card>
          <Card className="relative overflow-hidden">
            <h2 className="text-lg font-bold">Roteiro completo</h2>
            <div className="mt-3 space-y-2 blur-[3px]" aria-hidden="true">
              {Array.from({ length: Math.min(prefs.days, 3) }, (_, i) => (
                <div key={i} className="h-14 rounded-2xl bg-surface" />
              ))}
            </div>
            <div className="absolute inset-0 grid place-items-center bg-card/50">
              <span className="inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-bold shadow-2"><Icon name="lock" /> Disponível após o pagamento</span>
            </div>
          </Card>
        </div>

        <Card className="h-fit lg:sticky lg:top-28">
          <p className="text-xs font-bold uppercase tracking-widest text-secondary-deep">Desbloqueio</p>
          <p className="mt-1 text-4xl font-extrabold">{formatBRL(ITINERARY_PRICE_CENTS)}</p>
          <p className="text-sm text-muted-foreground">Pagamento único, sem assinatura.</p>
          <ul className="mt-4 space-y-2 text-sm">
            {["Roteiro dia a dia com horários", "Estimativa de gastos", "Orientações preventivas por parada", "Salvo na sua conta"].map((t) => (
              <li key={t} className="flex gap-2"><Icon name="check_circle" className="text-secondary-deep" /> {t}</li>
            ))}
          </ul>
          {user ? (
            <>
              {save.state === "saving" && <p className="mt-4 flex items-center gap-2 text-sm"><Spinner className="text-primary" /> Salvando preferências na sua conta…</p>}
              {save.state === "saved" && <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-secondary-deep"><Icon name="cloud_done" /> Preferências salvas na sua conta</p>}
              {save.state === "error" && <p role="alert" className="mt-4 rounded-2xl bg-destructive-soft p-3 text-sm text-destructive">{save.msg}</p>}
              <button
                type="button"
                disabled={save.state !== "saved" || status !== "ready"}
                onClick={() => save.id && navigate({ to: "/roteiro/checkout", search: { id: save.id } })}
                className={`${btn.primary} mt-4 w-full`}
              >
                <Icon name="lock_open" /> Continuar para o pagamento
              </button>
            </>
          ) : (
            <>
              <p className="mt-4 text-sm text-muted-foreground">Entre ou crie sua conta para continuar. Suas preferências ficam guardadas.</p>
              <Link to="/login" search={{ redirect: "/roteiro/previa" }} className={`${btn.primary} mt-3 w-full`}>
                <Icon name="login" /> Entrar e continuar
              </Link>
              <Link to="/cadastro" search={{ redirect: "/roteiro/previa" }} className={`${btn.ghost} mt-2 w-full`}>Criar cadastro</Link>
            </>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
