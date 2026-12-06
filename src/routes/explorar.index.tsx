import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/sc/AppShell";
import { PageTitle, btn, inputCls } from "@/components/sc/ui";
import { PlaceCard, TourismStatus } from "@/components/sc/TourismPublic";
import { CADASTUR, searchText, usePublicTourism } from "@/lib/data/public-tourism";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/explorar/")({ head: () => pageHead("Explorar", "Consulte locais reais de Salvador e suas fontes."), component: Explore });
function Explore() {
  const q = usePublicTourism(); const [text,setText] = useState(""); const [cat,setCat] = useState("Todos");
  const places = q.data?.places ?? [];
  const cats = ["Todos", ...new Set(places.map(p=>p.category))];
  const list = places.filter(p => (cat === "Todos" || p.category === cat) && searchText(`${p.name} ${p.address ?? ""} ${p.category}`).includes(searchText(text.trim())));
  return <AppShell wide><PageTitle eyebrow="Gratuito · sem cadastro" title="Explorar Salvador" subtitle="Consulte os locais publicados, endereços e fontes originais."/>
    <div className="mb-4 rounded-2xl border border-border bg-card p-4 text-sm">A inclusão de um local não equivale a credenciamento ou garantia de segurança. Consulte prestadores no <a href={CADASTUR} target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline">Cadastur — Ministério do Turismo ↗</a>. Confirme preços e horários com o estabelecimento.</div>
    <input type="search" aria-label="Buscar locais" placeholder="Buscar por nome ou bairro…" value={text} onChange={e=>setText(e.target.value)} className={`${inputCls} mb-3 rounded-full`}/>
    <div className="mb-5 flex flex-wrap gap-2">{cats.map(c=><button key={c} type="button" aria-pressed={cat===c} onClick={()=>setCat(c)} className={`min-h-11 rounded-full border px-4 text-sm font-bold ${cat===c?"bg-primary text-primary-foreground":"bg-card"}`}>{c}</button>)}</div>
    <TourismStatus pending={q.isPending} failed={q.isError} retry={()=>void q.refetch()}/>
    {q.data && <><p aria-live="polite" className="mb-3 text-sm text-muted-foreground">{list.length} resultado(s)</p>{list.length?<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map(p=><PlaceCard key={p.id} place={p}/>)}</div>:<div className="rounded-3xl bg-card p-6 text-center"><p>Nenhum local encontrado.</p><button onClick={()=>{setText("");setCat("Todos");}} className={`${btn.ghost} mt-3`}>Limpar filtros</button></div>}</>}
  </AppShell>;
}
