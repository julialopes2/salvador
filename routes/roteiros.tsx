import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/sc/AppShell";
import { Icon } from "@/components/sc/Icon";
import { SignInRequired } from "@/components/sc/SignInRequired";
import { Badge, Card, PageTitle, Spinner, btn } from "@/components/sc/ui";
import { useAuth } from "@/hooks/use-auth";
import { GENERATION_LABEL, itineraryService, type ItineraryRow } from "@/lib/services/itinerary";
import { pageHead } from "@/lib/seo";
import { PlacePhoto } from "@/components/sc/PlacePhoto";

export const Route = createFileRoute("/roteiros")({
  head: () => pageHead("Meus roteiros", "Seus roteiros personalizados salvos em Salvador."),
  component: Saved,
});

function Saved() {
  const { user, loading: authLoading } = useAuth();
  const [state, setState] = useState<{ loading: boolean; items: ItineraryRow[]; msg: string }>({ loading: true, items: [], msg: "" });
  useEffect(() => {
    if (!user) return;
    void itineraryService.listSaved().then((r) => setState(r.ok ? { loading: false, items: r.data, msg: "" } : { loading: false, items: [], msg: r.message }));
  }, [user]);

  return (
    <AppShell>
      <PageTitle eyebrow="Sua coleção" title="Meus roteiros salvos" subtitle="Roteiros criados ficam guardados na sua conta." />
      {authLoading ? (
        <Card className="flex items-center gap-3"><Spinner className="text-primary" /> Carregando…</Card>
      ) : !user ? (
        <SignInRequired message="Entre para ver os roteiros salvos na sua conta." redirect="/roteiros" />
      ) : state.loading ? (
        <Card className="flex items-center gap-3"><Spinner className="text-primary" /> Carregando roteiros…</Card>
      ) : state.msg ? (
        <p role="alert" className="rounded-2xl bg-destructive-soft p-4 text-destructive">{state.msg}</p>
      ) : state.items.length ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {state.items.map((it) => (
            <Link key={it.id} to="/roteiro/$id" params={{ id: it.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-3xl border border-border bg-card p-5 shadow-1 transition hover:shadow-2">
              <div className="min-w-0">
                <h2 className="truncate font-bold">{it.title}</h2>
                <p className="text-sm text-muted-foreground">Criado em {new Date(it.created_at).toLocaleDateString("pt-BR")}</p>
                <div className="mt-2"><Badge tone={it.generation_status === "ready" ? "secondary" : "gold"}>{GENERATION_LABEL[it.generation_status]}</Badge></div>
              </div>
              <Icon name="chevron_right" />
            </Link>
          ))}
        </div>
      ) : (
        <Card className="grid items-center gap-5 overflow-hidden p-0 md:grid-cols-2 md:p-0">
          <PlacePhoto place={{name:"Farol da Barra"}} large/>
          <div className="p-6">
            <h2 className="text-xl font-bold">Você ainda não tem roteiros</h2>
            <p className="mt-1 text-muted-foreground">Crie um roteiro personalizado para conhecer Salvador no seu ritmo.</p>
            <Link to="/roteiro/novo" className={`${btn.gold} mt-4`}><Icon name="auto_awesome" filled /> Criar roteiro</Link>
          </div>
        </Card>
      )}
    </AppShell>
  );
}
