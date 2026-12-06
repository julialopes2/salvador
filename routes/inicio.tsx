import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/sc/AppShell";
import { EmergencyStrip } from "@/components/sc/EmergencyStrip";
import { Icon } from "@/components/sc/Icon";
import { Badge, Card, btn } from "@/components/sc/ui";
import { usePublicTourism } from "@/lib/data/public-tourism";
import { AlertCards, PlaceCard, TourismStatus } from "@/components/sc/TourismPublic";

import { pageHead } from "@/lib/seo";
import { displayName, useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/inicio")({
  head: () => pageHead("Início", "Crie seu roteiro, consulte o mapa de riscos e explore Salvador com orientações de segurança."),
  component: Home,
});

function Home() {
  const { user, profile } = useAuth();
  const tourism = usePublicTourism();
  const highlights = (tourism.data?.places ?? []).filter((p) => p.category === "História" || p.category === "Ponto turístico").slice(0, 4);
  return (
    <AppShell wide>
      <div className="space-y-6">
        <section className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <div className="min-w-0">
            <Badge tone="gold" icon="sunny">Bem-vindo a Salvador</Badge>
            <h1 className="mt-2 text-[28px] font-extrabold tracking-tight md:text-4xl">Olá, {user ? displayName(profile, user) : "viajante"}! ☀️</h1>
            <p className="text-muted-foreground">Planeje seu dia e consulte orientações antes de sair.</p>
          </div>
        </section>
        <EmergencyStrip />

        <div className="grid gap-5 lg:grid-cols-3">
          {/* Destaque: roteiro personalizado */}
          <section className="relative overflow-hidden rounded-3xl bg-hero p-6 text-primary-foreground shadow-3 md:p-8 lg:col-span-2">
            <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-secondary/30 blur-3xl" />
            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 text-xs font-bold text-gold-foreground"><Icon name="auto_awesome" /> Roteiro personalizado</span>
                <span className="rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-bold">Apenas R$ 1,00 · pagamento único</span>
              </div>
              <h2 className="mt-4 text-2xl font-extrabold leading-tight md:text-4xl">Criar roteiro com Inteligência Artificial</h2>
              <p className="mt-2 max-w-xl text-primary-foreground/85">Conte suas preferências e receba um roteiro dia a dia, com estimativa de gastos e orientações preventivas.</p>
              <Link to="/roteiro/novo" className={`${btn.gold} mt-6 w-full text-lg sm:w-auto`}>
                <Icon name="bolt" filled /> Criar meu roteiro
              </Link>
            </div>
          </section>

          <section className="flex flex-col rounded-3xl bg-secondary-soft/60 p-6 shadow-1">
            <Badge tone="secondary" icon="map">Gratuito</Badge>
            <h3 className="mt-3 text-xl font-bold">Mapa de ocorrências</h3>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">Consulte registros históricos por bairro e horário, fontes oficiais e pontos de apoio.</p>
            <Link to="/mapa" className={`${btn.secondary} mt-4`}>Ver mapa <Icon name="arrow_forward" /></Link>
          </section>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <span className="grid size-12 place-items-center rounded-2xl bg-gold-soft text-gold-soft-foreground"><Icon name="storefront" filled /></span>
            <h3 className="mt-3 text-xl font-bold">Estabelecimentos e pontos turísticos</h3>
            <p className="mt-1 text-sm text-muted-foreground">Atrações, gastronomia e pontos de apoio, com fontes e consulta ao Cadastur.</p>
            <Link to="/explorar" className={`${btn.primary} mt-4`}>Explorar locais <Icon name="search" /></Link>
          </Card>
          <Card>
            <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary-deep"><Icon name="support_agent" filled /></span>
            <h3 className="mt-3 text-xl font-bold">Pontos de apoio</h3>
            <p className="mt-1 text-sm text-muted-foreground">Telefones de emergência e onde buscar ajuda em Salvador.</p>
            <Link to="/mapa" hash="apoio" className={`${btn.ghost} mt-4`}>Ver pontos de apoio</Link>
          </Card>
        </div>

        <Card><h2 className="text-xl font-bold">Comunidade Salvador Connect</h2><p className="my-2 text-sm">Compartilhe experiências e participe de fóruns temáticos moderados.</p><Link to="/comunidade" className={btn.primary}>Acessar comunidade</Link></Card>
        <section>
          <h2 className="mb-3 text-xl font-bold">Orientações e avisos de segurança</h2>
          <TourismStatus pending={tourism.isPending} failed={tourism.isError} retry={()=>void tourism.refetch()}/>
          {tourism.data && <AlertCards alerts={tourism.data.alerts}/>}
          <Link to="/mapa" hash="alertas" className={`${btn.ghost} mt-3`}>Consultar mapa e orientações</Link>
        </section>
        <section><div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-bold">Conheça Salvador</h2><Link to="/explorar" className="text-sm font-bold text-primary underline">Ver todos</Link></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{highlights.map(p=><PlaceCard key={p.id} place={p}/>)}</div></section>
      </div>
    </AppShell>
  );
}
