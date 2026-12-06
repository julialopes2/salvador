import { PlacePhoto } from "@/components/sc/PlacePhoto";
import { OccurrencePanel } from "@/components/sc/OccurrencePanel";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/sc/AppShell";
import { Badge, Card, btn } from "@/components/sc/ui";
import { SourceLink, TourismStatus } from "@/components/sc/TourismPublic";
import { CADASTUR, mapsSearch, usePublicTourism } from "@/lib/data/public-tourism";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/explorar/$id")({ head:()=>pageHead("Detalhes do local", "Informações e fonte do local em Salvador."), component: Detail });
function Detail() {
  const {id}=Route.useParams(); const q=usePublicTourism(); const p=q.data?.places.find(p=>p.id===id);
  return <AppShell><Link to="/explorar" className="mb-4 inline-block font-semibold text-primary">← Voltar para Explorar</Link><TourismStatus pending={q.isPending} failed={q.isError} retry={()=>void q.refetch()}/>{!p ? (q.data && <Card>Local não encontrado ou não publicado.</Card>) : <div className="grid gap-4 lg:grid-cols-[1fr_340px]"><Card><PlacePhoto key={p.id} place={p} large/><Badge tone="muted">{p.category}</Badge><h1 className="mt-2 text-3xl font-extrabold">{p.name}</h1><p className="mt-3 text-muted-foreground">{p.address ?? "Endereço não informado"}</p><p className="mt-4">{p.description}</p><div className="mt-4"><SourceLink url={p.source_url}/></div></Card><Card><h2 className="font-bold">Informações úteis</h2><p className="mt-2 text-sm">Horário: {p.opening_hours ?? "Consulte a fonte original."}</p>{p.contact && <p className="mt-2 text-sm">Contato: {/^\d{10,13}$/.test(p.contact) ? <a className="underline" href={`tel:${p.contact}`}>{p.contact}</a> : p.contact}</p>}<p className="mt-2 text-sm">{p.category === "Ponto de apoio" ? "Serviço público; confira a fonte." : "Credenciamento não confirmado. Consulte o Cadastur antes de contratar."}</p><a href={CADASTUR} target="_blank" rel="noopener noreferrer" className="mt-3 block text-sm text-primary underline">Consultar Cadastur ↗</a><a href={mapsSearch(p.name,p.address)} target="_blank" rel="noopener noreferrer" className={`${btn.primary} mt-4 w-full`}>Localizar no mapa ↗</a><Link to="/mapa" className={`${btn.ghost} mt-2 w-full`}>Ver orientações de segurança</Link></Card>{p.statistical_region && <OccurrencePanel region={p.statistical_region}/>}</div>}</AppShell>;
}
