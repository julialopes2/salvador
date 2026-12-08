import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/sc/AppShell";
import { Icon } from "@/components/sc/Icon";
import { SignInRequired } from "@/components/sc/SignInRequired";
import { Card, PageTitle, PendingNotice, Spinner, btn } from "@/components/sc/ui";
import { useServiceSubmit } from "@/components/sc/useServiceSubmit";
import { useAuth } from "@/hooks/use-auth";
import { track } from "@/lib/analytics";
import { itinerarySearch } from "@/lib/search";
import { itineraryService, type ItineraryRow } from "@/lib/services/itinerary";
import { formatBRL, ITINERARY_PRICE_CENTS, paymentService, type CheckoutSession, type PaymentMode } from "@/lib/services/payments";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/roteiro/checkout")({
  validateSearch: itinerarySearch,
  head: () => pageHead("Pagamento", "Desbloqueie seu roteiro personalizado por R$ 1,00, em pagamento único."),
  component: Checkout,
});

function Checkout() {
  const { id } = Route.useSearch();
  const { user, loading: authLoading } = useAuth();
  const [itinerary, setItinerary] = useState<ItineraryRow | null | undefined>(undefined);
  const [session, setSession] = useState<CheckoutSession | null>(null);
  const [mode,setMode]=useState<PaymentMode|"disabled"|null>(null);
  useEffect(()=>{void paymentService.mode().then(setMode).catch(()=>setMode(null));},[]);
  const { loading, error, run } = useServiceSubmit<CheckoutSession>();

  useEffect(() => {
    if (!user || !id) return;
    void itineraryService.get(id).then((r) => setItinerary(r.ok ? r.data : null));
    void track("checkout_started");
  }, [user, id]);

  const redirect = id ? `/roteiro/checkout?id=${id}` : "/roteiro/previa";

  return (
    <AppShell>
      <PageTitle eyebrow="Passo 3 de 3 · Pagamento" title="Desbloquear roteiro completo" back={{ to: "/roteiro/previa", label: "Voltar à prévia" }} />
      {authLoading ? (
        <Card className="flex items-center gap-3"><Spinner className="text-primary" /> Carregando…</Card>
      ) : !user ? (
        <SignInRequired message="O pagamento exige uma conta para que o roteiro fique salvo e vinculado a você." redirect={redirect} />
      ) : !id || itinerary === null ? (
        <Card className="text-center">
          <p className="font-bold">Nenhum roteiro selecionado para pagamento.</p>
          <Link to="/roteiro/novo" className={`${btn.primary} mt-4`}>Criar roteiro</Link>
        </Card>
      ) : itinerary === undefined ? (
        <Card className="flex items-center gap-3"><Spinner className="text-primary" /> Carregando roteiro…</Card>
      ) : !itinerary.preview_content ? (
        <Card><p>Gere a prévia antes de pagar.</p><Link to="/roteiro/previa" className={`${btn.primary} mt-4`}>Voltar à prévia</Link></Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <p className="text-xs font-bold uppercase tracking-widest text-primary">Resumo da compra</p>
            <h2 className="mt-1 text-xl font-bold">{itinerary?.title ?? "Roteiro turístico personalizado"}</h2>
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              {[["all_inclusive", "Acesso permanente"], ["route", "Roteiro dia a dia"], ["savings", "Estimativa de gastos"], ["shield", "Orientações preventivas"]].map(([i, t]) => (
                <span key={t} className="flex items-center gap-2 rounded-xl bg-surface-low px-3 py-2"><Icon name={i ?? ""} className="text-primary" /> {t}</span>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-surface p-4">
              <div><p className="text-sm font-semibold">Pagamento único</p><p className="text-xs text-muted-foreground">Sem assinatura recorrente</p></div>
              <p className="text-3xl font-extrabold">{formatBRL(ITINERARY_PRICE_CENTS)}</p>
            </div>
          </Card>

          <Card>
            <div className="mb-4 flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-secondary-deep text-secondary-foreground"><Icon name="payments" /></span>
              <div><h2 className="font-bold">Mercado Pago</h2><p className="text-sm text-muted-foreground">Checkout protegido pelo provedor de pagamento</p></div>
            </div>
            {mode==="test"?<PendingNotice title="Ambiente de teste">Use exclusivamente a conta de comprador de teste e saldo fictício. O acesso de demonstração não equivale à compra comercial.</PendingNotice>:mode==="live"?<div className="rounded-xl border p-3 text-sm font-semibold">Pagamento real de R$ 1,00, uma única vez. Confirme apenas se deseja comprar.</div>:mode==="disabled"?<PendingNotice title="Pagamento em validação">Os recursos gratuitos continuam disponíveis. A compra será habilitada após validação do provedor.</PendingNotice>:<p role="status">Consultando ambiente de pagamento…</p>}
            {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
            <button type="button" disabled={loading || !id || !mode || mode==="disabled"} onClick={() => id && mode && mode!=="disabled" && void run(() => paymentService.createCheckout(id,mode), setSession)} className={`${btn.primary} mt-4 w-full`}>
              {loading ? <Spinner /> : <Icon name="payments" />} {session ? "Consultar checkout" : (mode==="live"?"Preparar pagamento real de ":"Preparar checkout de teste de ") + formatBRL(ITINERARY_PRICE_CENTS)}
            </button>
            {session && <a href={session.checkoutUrl} target={mode === "test" ? "_blank" : undefined} rel="noopener noreferrer" className={`${btn.primary} mt-2 w-full`}>Abrir Mercado Pago <Icon name="open_in_new" /></a>}
            {session && <p className="mt-2 text-xs text-muted-foreground">{mode === "test" ? "Pague com o saldo fictício, retorne a esta aba e clique em Já paguei — verificar pagamento." : "Após concluir o checkout, retorne ao Salvador Connect para confirmação automática."}</p>}
            {id && <Link to="/roteiro/confirmacao" search={{ id }} className={`${btn.ghost} mt-2 w-full`}>Já paguei — verificar pagamento</Link>}
            <p className="mt-3 text-xs text-muted-foreground">A liberação acontece somente após a confirmação do pagamento pelo gateway. Nenhum pagamento é aprovado por simulação.</p>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
