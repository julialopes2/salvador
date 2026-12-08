import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/sc/AppShell";
import { Icon } from "@/components/sc/Icon";
import { SignInRequired } from "@/components/sc/SignInRequired";
import { Badge, Card, PageTitle, Spinner, btn } from "@/components/sc/ui";
import { useAuth } from "@/hooks/use-auth";
import { isUuid } from "@/lib/search";
import { GENERATION_LABEL, itineraryService, type FullContent, type ItineraryRow } from "@/lib/services/itinerary";

import { pageHead } from "@/lib/seo";
import { PlacePhoto } from "@/components/sc/PlacePhoto";

export const Route = createFileRoute("/roteiro/$id")({
  head: () => {
    const h = pageHead("Roteiro", "Seu roteiro personalizado em Salvador.");
    return { meta: [...h.meta, { name: "robots", content: "noindex" }] };
  },
  component: FullItinerary,
});

type State = { loading: boolean; row: ItineraryRow | null; content: FullContent | null; paid: boolean; msg: string };

function FullItinerary() {
  const { id } = Route.useParams();
  const { user, loading: authLoading } = useAuth();
  const [s, setS] = useState<State>({ loading: true, row: null, content: null, paid: false, msg: "" });

  useEffect(() => {
    if (!user) return;
    if (!isUuid(id)) return setS({ loading: false, row: null, content: null, paid: false, msg: "" });
    void (async () => {
      const r = await itineraryService.get(id);
      if (!r.ok) return setS({ loading: false, row: null, content: null, paid: false, msg: r.message });
      if (!r.data) return setS({ loading: false, row: null, content: null, paid: false, msg: "" });
      const c = await itineraryService.getFullContent(id);
      const paid = c.ok && !!c.data;
      setS({ loading: false, row: r.data, content: c && c.ok ? c.data : null, paid, msg: c.ok ? "" : c.message });
    })();
  }, [user, id]);

  if (!authLoading && !user) return <AppShell><SignInRequired message="Entre para ver seus roteiros." redirect={`/roteiro/${id}`} /></AppShell>;

  return (
    <AppShell>
      <div className="relative mb-6 overflow-hidden rounded-3xl">
        <PlacePhoto place={{name:"Ilha dos Frades"}} large/>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b from-primary-deep/90 to-transparent" />
        <h1 className="absolute top-5 left-5 right-5 text-3xl font-extrabold text-primary-foreground">{s.row?.title ?? "Seu roteiro em Salvador"}</h1>
      </div>
      {authLoading || s.loading ? (
        <Card className="flex items-center gap-3"><Spinner className="text-primary" /> Carregando roteiro…</Card>
      ) : !s.row ? (
        <Card className="text-center">
          <PageTitle title="Roteiro não encontrado" subtitle={s.msg || "Este roteiro não existe ou não pertence à sua conta."} />
          <Link to="/roteiros" className={btn.primary}>Meus roteiros</Link>
        </Card>
      ) : s.paid && s.content ? (
        <div className="space-y-4">
          {s.content.demo && <Card><p className="font-bold">Demonstração — pagamento de teste confirmado</p><p className="text-sm">Este acesso não representa uma compra comercial.</p></Card>}
          <Card><h2 className="font-bold">Estimativa de gastos para o grupo</h2><p className="text-xl font-bold">{s.content.days.reduce((sum,d)=>sum+d.stops.reduce((a,st)=>a+(st.cost_brl??0),0),0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}</p><p className="text-xs text-muted-foreground">Estimativas de planejamento; confirme preços, horários e condições. Não há garantia de segurança.</p></Card>
          {s.content.days.map((d) => (
            <Card key={d.day}>
              <h2 className="text-lg font-bold">Dia {d.day} · {d.title}</h2>
              <ul className="mt-3 space-y-2">{d.stops.map((st) => <li key={st.time + st.place} className="text-sm"><b>{st.time}</b> — {st.place}: {st.note}{typeof st.cost_brl === "number" && <span className="block text-muted-foreground">Estimativa: {st.cost_brl.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}</span>}</li>)}</ul>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="text-center">
          <Icon name="lock" className="text-5xl text-primary" />
          <div className="mt-2"><Badge tone="gold">{GENERATION_LABEL[s.row.generation_status]}</Badge></div>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">
            {s.paid
              ? "Pagamento confirmado. O conteúdo ainda não está disponível."
              : "O roteiro completo só é liberado depois da confirmação real do pagamento de R$ 1,00."}
          </p>
          {s.msg && <p role="alert" className="text-destructive">{s.msg}</p>}
          {!s.paid && (
            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
              {s.row.preview_content ? <Link to="/roteiro/checkout" search={{ id: s.row.id }} className={btn.primary}>Ir para o pagamento</Link> : <Link to="/roteiro/novo" className={btn.primary}>Criar roteiro com IA</Link>}
              <Link to="/roteiros" className={btn.ghost}>Meus roteiros</Link>
            </div>
          )}
        </Card>
      )}
    </AppShell>
  );
}
