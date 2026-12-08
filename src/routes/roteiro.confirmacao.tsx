import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/sc/AppShell";
import { Icon } from "@/components/sc/Icon";
import { SignInRequired } from "@/components/sc/SignInRequired";
import { Card, Spinner, btn } from "@/components/sc/ui";
import { useAuth } from "@/hooks/use-auth";
import { itinerarySearch } from "@/lib/search";
import { canUnlockItinerary, paymentService, type PaymentStatus, type PaymentMode } from "@/lib/services/payments";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/roteiro/confirmacao")({
  validateSearch: (search: Record<string,unknown>) => ({...itinerarySearch(search), paymentId: /^\d{1,30}$/.test(String(search["payment_id"] ?? search["collection_id"] ?? "")) ? String(search["payment_id"] ?? search["collection_id"]) : undefined}),
  head: () => pageHead("Confirmação de pagamento", "Verificação do pagamento do roteiro personalizado."),
  component: Confirmation,
});

const STATUS_TEXT: Record<PaymentStatus, string> = {
  pending: "Pagamento pendente: aguardando a confirmação do gateway.",
  paid: "Pagamento confirmado.",
  failed: "O pagamento falhou. Tente novamente.",
  cancelled: "O pagamento foi cancelado.",
  refunded: "O pagamento foi estornado.",
};

function Confirmation() {
  const { id, paymentId } = Route.useSearch();
  const { user, loading: authLoading } = useAuth();
  const [mode,setMode]=useState<PaymentMode|"disabled"|null>(null);
  useEffect(()=>{void paymentService.mode().then(setMode).catch(()=>setMode(null));},[]);
  const [state, setState] = useState<{ loading: boolean; status: PaymentStatus | null; msg: string }>({ loading: true, status: null, msg: "" });

  const check = useCallback(() => {
    if (!id) return setState({ loading: false, status: null, msg: "" });
    setState((s) => ({ ...s, loading: true }));
    void paymentService.verify(id,paymentId).then((r) =>
      setState(r.ok ? { loading: false, status: r.data, msg: "" } : { loading: false, status: null, msg: r.message }),
    );
  }, [id,paymentId]);
  useEffect(() => {
    if (user) check();
  }, [user, check]);

  const paid = canUnlockItinerary(state.status);
  const polls=useRef(0);
  useEffect(() => {
    if (!user || !id || paid || state.loading || state.status !== "pending" || polls.current>=12) return;
    polls.current++;
    const timer=setTimeout(check,5000); return ()=>clearTimeout(timer);
  },[user,id,paid,state.loading,state.status,check]);

  if (!authLoading && !user)
    return <AppShell><SignInRequired message="Entre para verificar o pagamento do seu roteiro." redirect={id ? `/roteiro/confirmacao?id=${id}${paymentId ? `&payment_id=${paymentId}` : ""}` : "/roteiros"} /></AppShell>;


  return (
    <AppShell>
      <Card className="mx-auto max-w-lg text-center">
        {authLoading || state.loading ? (
          <div className="py-10"><Spinner className="size-10 text-primary" /><p className="mt-4 font-semibold">Verificando pagamento…</p></div>
        ) : paid && id ? (
          <>
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-secondary-soft text-secondary-deep"><Icon name="check_circle" filled className="text-4xl" /></span>
            <h1 className="mt-4 text-2xl font-extrabold">{mode === "test" ? "Pagamento de teste confirmado" : "Pagamento confirmado"}</h1>
            <Link to="/roteiro/$id" params={{ id }} className={`${btn.primary} mt-6 w-full`}>Ver roteiro completo</Link>
          </>
        ) : (
          <>
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-gold-soft text-gold-soft-foreground"><Icon name="hourglass_top" className="text-4xl" /></span>
            <h1 className="mt-4 text-2xl font-extrabold">{mode==="test"&&state.status==="paid"?"Pagamento de teste confirmado":"Aguardando confirmação do pagamento"}</h1>
            <p className="mt-2 text-muted-foreground">{state.status ? STATUS_TEXT[state.status] : "Não há pagamento registrado para este roteiro."} {mode==="test"?" Use apenas conta e saldo fictícios.":" O conteúdo é liberado somente após confirmação real pelo gateway."}</p>
            {state.msg && <p role="alert" className="mt-3 text-sm text-destructive">{state.msg}</p>}
            <button type="button" onClick={check} className={`${btn.primary} mt-6 w-full`}><Icon name="refresh" /> Verificar novamente</button>
            <Link to="/roteiro/checkout" search={id ? { id } : {}} className={`${btn.ghost} mt-2 w-full`}>Voltar ao pagamento</Link>
          </>
        )}
      </Card>
    </AppShell>
  );
}
