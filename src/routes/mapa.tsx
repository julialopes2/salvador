import { recordDisplay } from "@/lib/data/occurrence-display";
import { OccurrencePanel } from "@/components/sc/OccurrencePanel";
import { useCounts, regionKey, matchingCounts, type Count } from "@/lib/data/occurrences";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/sc/AppShell";
import { Icon } from "@/components/sc/Icon";
import { Badge, Card, PageTitle, btn } from "@/components/sc/ui";
import { SalvadorMap } from "@/components/sc/SalvadorMap";
import { AlertCards, PlaceCard, SourceLink, TourismStatus } from "@/components/sc/TourismPublic";
import { activeAlerts, INEMA, SSP, usePublicTourism, mapsSearch } from "@/lib/data/public-tourism";
import { track } from "@/lib/analytics";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/mapa")({ head: () => pageHead("Mapa de riscos", "Mapa geográfico, orientações preventivas e pontos de apoio em Salvador."), component: RiskMap });
const slots = [{id:"manha",label:"Manhã",range:"6h–12h",tip:"Confira os horários das atrações e planeje os deslocamentos."},{id:"tarde",label:"Tarde",range:"12h–18h",tip:"Proteja os pertences e organize o retorno antes de sair."},{id:"noite",label:"Noite",range:"18h–0h",tip:"Prefira vias movimentadas e iluminadas e planeje o transporte de volta."},{id:"madrugada",label:"Madrugada",range:"0h–6h",tip:"Evite deslocamentos desnecessários por locais isolados e confira o transporte."}] as const;

function RiskMap() {
  const q = usePublicTourism();
  const countData = useCounts();
  const [slot,setSlot] = useState<(typeof slots)[number]["id"]>("tarde");
  const [id,setId] = useState("");
  const [locating,setLocating] = useState(false);
  const [locationNote,setLocationNote] = useState("");
  useEffect(() => { void track("map_viewed"); }, []);
  const areas = useMemo(() => {
    const byName = new Map<string, NonNullable<typeof q.data>["areas"][number]>();
    for (const a of q.data?.areas ?? []) if (a.time_period === "dia_todo") byName.set(a.area_name,a);
    for (const a of q.data?.areas ?? []) if (a.time_period === slot) byName.set(a.area_name,a);
    return [...byName.values()];
  }, [q.data,slot]);
  const selected = areas.find(a => a.id === id) ?? areas[0];
  const [pointId,setPointId] = useState("");
  const places=(q.data?.places??[]).filter(p=>p.statistical_region);
  const chosenPoint=places.find(p=>p.id===pointId);
  const [historicalRegion,setHistoricalRegion]=useState("");
  const [kind,setKind]=useState<Count["source_kind"]>("mortes_violentas");
  const region=chosenPoint?.statistical_region || historicalRegion || selected?.area_name || "";
  const markers=[...areas.map(a=>({...a,region:a.area_name})),...places.filter(p=>p.latitude!=null&&p.longitude!=null).map(p=>({id:p.id,area_name:p.name,latitude:p.latitude,longitude:p.longitude,region:p.statistical_region??""}))].map(a=>{const r=matchingCounts(countData.data??[],a.region,kind).find(r=>r.period===slot);const level=recordDisplay(r);return {...a,color:level.color,note:level.label};});
  const neighborhoods=[...new Map((countData.data??[]).map(r=>[regionKey(r.neighborhood),r.neighborhood])).values()].sort((a,b)=>a.localeCompare(b,"pt-BR"));
  const selectedIds = new Set((q.data?.areas ?? []).filter(a => a.area_name === selected?.area_name).map(a => a.id));
  const alerts = (q.data?.alerts ?? []).filter(a => activeAlerts([a], a.area_id ?? undefined).length > 0 && (!a.area_id || (regionKey(region)===regionKey(selected?.area_name??"") && selectedIds.has(a.area_id))));
  function locate() {
    if (!navigator.geolocation) { setLocationNote("Localização indisponível neste navegador. Selecione a região manualmente."); return; }
    setLocating(true); setLocationNote("");
    navigator.geolocation.getCurrentPosition(({coords})=>{
      const rad = Math.PI / 180;
      const nearby = areas.flatMap(a=>{
        if(a.latitude==null || a.longitude==null) return [];
        const h = Math.sin((a.latitude-coords.latitude)*rad/2)**2 + Math.cos(coords.latitude*rad)*Math.cos(a.latitude*rad)*Math.sin((a.longitude-coords.longitude)*rad/2)**2;
        return [{area:a, km:6371*2*Math.asin(Math.sqrt(Math.min(1,h)))}];
      }).sort((a,b)=>a.km-b.km)[0];
      if(nearby && nearby.km <= 3 && coords.accuracy <= 3000) { setId(nearby.area.id); setPointId(""); setHistoricalRegion(""); setLocationNote(`Referência mais próxima: ${nearby.area.area_name} (aprox. ${nearby.km.toFixed(1)} km do marcador). Consulte as orientações abaixo; isso não identifica o bairro exato.`); }
      else setLocationNote("Nenhuma referência próxima identificada com precisão suficiente. Selecione a região manualmente.");
      setLocating(false);
    },()=>{setLocationNote("Não foi possível obter a localização. Selecione a região manualmente.");setLocating(false);},{enableHighAccuracy:false,timeout:10000,maximumAge:60000});
  }
  return <AppShell wide>
    <PageTitle eyebrow="Gratuito · sem cadastro" title="Mapa de ocorrências e prevenção" subtitle="Explore a geografia de Salvador, selecione uma região e consulte orientações por período."/>
    <Card className="mb-5"><h2 className="font-bold">Como interpretar o mapa</h2><p className="mt-1 text-sm">Consulte a distribuição histórica por bairro, tipo de registro e período. Ausência de dados não significa ausência de risco. O mapa não estima probabilidade de crime nem monitora ocorrências em tempo real. Consulte as fontes oficiais antes de sair.</p><a href={SSP} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-bold text-primary underline">Estatísticas oficiais da SSP-BA ↗</a></Card>
    <TourismStatus pending={q.isPending} failed={q.isError} retry={() => void q.refetch()}/>
    <fieldset className="mb-5"><legend className="mb-2 font-bold">1. Escolha o período</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{slots.map(s => <button key={s.id} type="button" aria-pressed={slot === s.id} onClick={() => setSlot(s.id)} className={`min-h-14 rounded-2xl border px-3 font-bold ${slot === s.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{s.label}<span className="block text-xs">{s.range}</span></button>)}</div></fieldset>
    <div className="grid gap-5 lg:grid-cols-[1fr_370px]">
      <section><h2 className="mb-2 font-bold">2. Selecione uma região</h2><button type="button" className={`${btn.ghost} mb-2`} onClick={locate} disabled={locating || !areas.length}>{locating ? "Localizando…" : "Usar minha localização para selecionar região próxima"}</button><p className="mb-3 text-xs text-muted-foreground">Opcional. A localização é utilizada apenas no navegador, sem registro no banco. As referências são aproximadas.</p>{locationNote && <p role="status" className="mb-3 text-sm">{locationNote}</p>}<label className="mb-3 block font-bold text-sm">Tipo de registro no mapa<select className="mt-1 w-full rounded-xl border bg-background p-2" value={kind} onChange={e=>setKind(e.target.value as Count["source_kind"])}><option value="mortes_violentas">Mortes violentas — por horário</option><option value="veiculos">Furtos e roubos de veículos — totais anuais</option></select></label><div className="mb-2 flex flex-wrap gap-3 text-xs">{[{color:"#c4d9ec",label:"0 registros na base"},{color:"#77a9cf",label:"1–2 registros"},{color:"#3976a8",label:"3–5 registros"},{color:"#174b79",label:"6 ou mais"},{color:"#a6adb6",label:"Horário sem dados"}].map(x=><span key={x.label} className="inline-flex items-center gap-1"><span className="size-3 rounded-full" style={{background:x.color}}/>{x.label}</span>)}</div><SalvadorMap areas={markers} selectedId={pointId||selected?.id} onSelect={value=>{const point=places.find(p=>p.id===value);setHistoricalRegion("");if(point){setPointId(value);}else{setId(value);setPointId("");}}}/><div className="mt-3 flex flex-wrap gap-2">{areas.map(a => <button key={a.id} type="button" aria-pressed={a.id === selected?.id} className={`rounded-full border px-4 py-2 text-sm font-semibold ${a.id === selected?.id ? "bg-primary text-primary-foreground" : "bg-card"}`} onClick={() => {setId(a.id);setPointId("");setHistoricalRegion("");}}>{a.area_name}</button>)}</div></section>
      <div className="space-y-4"><Card><label className="block font-bold">Consultar ponto turístico<select value={pointId} onChange={e=>{setPointId(e.target.value);setHistoricalRegion("");}} className="mt-2 w-full rounded-xl border bg-background p-2"><option value="">Escolher local</option>{places.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label className="mt-3 block font-bold">Ou consultar bairro da SSP<select value={historicalRegion} onChange={e=>{setHistoricalRegion(e.target.value);setPointId("");}} className="mt-2 w-full rounded-xl border bg-background p-2"><option value="">Escolher bairro</option>{neighborhoods.map(n=><option key={n} value={n}>{n}</option>)}</select></label></Card>{chosenPoint&&<p className="text-sm font-semibold">Local selecionado: {chosenPoint.name} · bairro de referência: {region}</p>}{region&&<OccurrencePanel region={region} period={slot} sourceKind={kind}/>}<Card><h2 className="text-xl font-bold">Orientações gerais · {region || "Selecione uma região"}</h2><div className="mt-2"><Badge tone="muted">Orientação preventiva geral</Badge></div><p className="mt-3 text-sm">{regionKey(region)===regionKey(selected?.area_name??"") ? selected?.description : "Consulte as orientações gerais e os pontos de apoio. Não há avaliação individual do local."}</p><p className="mt-4 text-xs font-bold uppercase text-secondary-deep">Orientação geral do Salvador Connect</p><p className="mt-1 text-sm">{regionKey(region)===regionKey(selected?.area_name??"") ? selected?.safety_recommendations : "Combine valores antes de contratar serviços e preserve seus pertences."}</p><p className="mt-3 text-sm font-medium">{slots.find(s=>s.id===slot)?.tip}</p>{selected?.source_name && regionKey(region)===regionKey(selected.area_name) && <p className="mt-4 text-xs text-muted-foreground">{selected.source_name}</p>}{selected && regionKey(region)===regionKey(selected.area_name) && <><SourceLink url={selected.source_url}/><a className={`${btn.ghost} mt-3 w-full`} href={mapsSearch(selected.area_name)} target="_blank" rel="noopener noreferrer">Localizar região ↗</a></>}</Card></div>
    </div>
    <section className="mt-8" id="alertas"><h2 className="mb-2 text-xl font-bold">Orientações e avisos de segurança</h2><p className="mb-4 text-sm text-muted-foreground">Conteúdo publicado na base, atualizado ao consultar o site. Não é um serviço de alertas instantâneos. Para condições atuais de chuva, consulte <a className="underline" href={INEMA} target="_blank" rel="noopener noreferrer">INEMA</a>.</p><AlertCards alerts={alerts}/></section>
    <section className="mt-8 scroll-mt-28" id="apoio"><h2 className="mb-3 text-xl font-bold">Pontos de apoio e emergência</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[{name:"Polícia Militar",phone:"190"},{name:"SAMU",phone:"192"},{name:"Bombeiros",phone:"193"},{name:"Defesa Civil",phone:"199"}].map(s=><a key={s.phone} href={`tel:${s.phone}`} className="rounded-2xl border border-border bg-card p-4 font-semibold"><Icon name="call"/> {s.name} · {s.phone}</a>)}</div><div className="mt-4 grid gap-3 sm:grid-cols-2">{(q.data?.places ?? []).filter(p=>p.category === "Ponto de apoio").map(p=><PlaceCard key={p.id} place={p}/>)}</div><p className="mt-3 text-xs text-muted-foreground">Em uma emergência, utilize os canais oficiais. O aplicativo não substitui os serviços de emergência.</p><Link to="/roteiro/novo" className={`${btn.gold} mt-5`}>Criar roteiro personalizado</Link></section>
  </AppShell>;
}
