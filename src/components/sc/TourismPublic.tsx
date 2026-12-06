import { PlacePhoto } from "./PlacePhoto";
import { Link } from "@tanstack/react-router";
import { Badge, Card, btn } from "@/components/sc/ui";
import { Icon } from "@/components/sc/Icon";
import { safeSource, type Place, type SafetyAlert } from "@/lib/data/public-tourism";

export function SourceLink({ url }: { url: string | null }) {
  const href = safeSource(url);
  return href ? <a href={href} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-primary underline underline-offset-2">Consultar fonte original ↗</a> : null;
}
export function TourismStatus({ pending, failed, retry }: { pending: boolean; failed: boolean; retry: () => void }) {
  if (failed) return <div role="alert" className="mb-4 rounded-2xl border border-border bg-card p-4"><p>Não foi possível atualizar as informações. Não interprete a falta de dados como ausência de risco.</p><button className={`${btn.ghost} mt-3`} onClick={retry}>Tentar novamente</button></div>;
  return pending ? <p role="status" className="mb-4 text-sm text-muted-foreground">Carregando informações publicadas…</p> : null;
}
export function PlaceCard({ place: p }: { place: Place }) {
  return <article className="flex flex-col rounded-3xl border border-border bg-card p-5 shadow-1">
    <PlacePhoto place={p}/><div className="mb-3 flex items-center gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary-soft text-secondary-deep"><Icon name={p.category === "Ponto de apoio" ? "local_hospital" : p.category === "Gastronomia" ? "restaurant" : "location_on"} /></span><Badge tone="muted">{p.category}</Badge></div>
    <h2 className="text-lg font-bold">{p.name}</h2><p className="mt-1 text-sm text-muted-foreground">{p.address ?? "Endereço não informado"}</p>
    <p className="my-3 flex-1 text-sm">{p.description}</p>
    <p className="mb-3 text-xs text-muted-foreground">{p.category === "Ponto de apoio" ? "Serviço público: consulte a fonte" : "Credenciamento não confirmado pelo Salvador Connect"}</p>
    <Link to="/explorar/$id" params={{ id: p.id }} className={btn.primary}>Ver detalhes</Link>
  </article>;
}
export function AlertCards({ alerts }: { alerts: SafetyAlert[] }) {
  if (!alerts.length) return <p className="text-sm text-muted-foreground">Nenhuma orientação ou aviso publicado para esta seleção. Isso não indica ausência de risco.</p>;
  return <div className="grid gap-3 sm:grid-cols-2">{alerts.map(a => <Card key={a.id}>
    <Badge tone="gold" icon="info">{a.category}</Badge><h3 className="mt-2 font-bold">{a.title}</h3><p className="my-2 text-sm">{a.description}</p>
    {a.valid_until && <p className="mb-2 text-xs text-muted-foreground">Válido até {new Date(a.valid_until).toLocaleDateString("pt-BR", { timeZone: "America/Bahia" })}</p>}
    <SourceLink url={a.source_url}/>
  </Card>)}</div>;
}
