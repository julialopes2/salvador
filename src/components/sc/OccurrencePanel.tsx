import { useState } from 'react';
import { Card } from './ui';
import { incidence,matchingCounts,PERIODS,useCounts,type Count } from '@/lib/data/occurrences';
export function OccurrencePanel({region,period,sourceKind}:{region:string;period?:string;sourceKind?:Count["source_kind"]}){
 const q=useCounts(); const [localKind,setKind]=useState<Count['source_kind']>('mortes_violentas');
 const kind=sourceKind??localKind; const rows=matchingCounts(q.data??[],region,kind); const selected=rows.find(r=>r.period===period); const ref=rows[0];
 return <Card><h2 className="text-lg font-bold">Histórico de registros · {region}</h2><p className="mt-1 text-xs text-muted-foreground">SSP-BA · janeiro a dezembro de 2025 · bairro de referência, não a atração ou seu entorno imediato.</p>
 {!sourceKind&&<label className="mt-3 block text-sm font-semibold">Tipo de registro<select className="mt-1 w-full rounded-xl border bg-background p-2" value={kind} onChange={e=>setKind(e.target.value as Count['source_kind'])}><option value="mortes_violentas">Mortes violentas — por horário</option><option value="veiculos">Furtos e roubos de veículos — totais anuais</option></select></label>}
 {q.isPending?<p>Consultando base…</p>:q.isError?<p role="alert">Não foi possível consultar a base oficial importada.</p>:!ref?<p className="my-3 text-sm font-semibold">Sem correspondência para este bairro nesta base importada. Não significa zero registros.</p>:<>
 <div className="my-3 rounded-xl bg-surface p-3"><p className="text-xs">Total de registros no bairro em 2025</p><p className="text-3xl font-extrabold">{ref.known_total+ref.unknown_hours}</p><p className="text-xs text-muted-foreground">{ref.known_total} com horário · {ref.unknown_hours} sem horário</p></div>
 {ref.known_total===0?<p className="my-2 text-sm">A fonte não informa horários. O total anual está disponível, mas não é possível atribuir ocorrências aos períodos do dia.</p>:<>
 {ref.known_total<20&&<p className="mb-3 rounded-xl border p-2 text-xs">Amostra pequena: veja os números reais, mas não há base para uma classificação confiável por horário.</p>}
 {PERIODS.map(p=>{const row=rows.find(x=>x.period===p.id);const pct=row?100*row.count/ref.known_total:0;return <div key={p.id} className={`my-2 rounded-lg p-2 ${p.id===period?'border-2 border-primary':''}`}><div className="flex justify-between text-sm"><span>{p.label} ({p.range})</span><strong>{row?.count??'—'}</strong></div><div className="mt-1 h-2 rounded bg-muted"><div className="h-full rounded bg-primary" style={{width:`${pct}%`}}/></div><span className="text-xs text-muted-foreground">{row?`${pct.toFixed(1)}% dos registros com horário`: 'Não informado'}</span></div>})}
 {selected&&<p className="font-bold text-sm" style={{color:incidence(selected).color}}>{incidence(selected).label}</p>}</>}
 <a className="mt-2 block text-sm underline" href={ref.source_url} target="_blank" rel="noopener noreferrer">Arquivo oficial utilizado ↗</a></>}
 <p className="mt-3 text-xs text-muted-foreground">Contagens históricas, não probabilidade de vitimização. As mortes violentas incluem diferentes naturezas, inclusive intervenções legais de agentes do Estado. A classificação relativa exige pelo menos 20 registros com horário e até 20% de horários ausentes. A fonte não cobre todos os crimes, não fornece fluxo de turistas nem alertas em tempo real.</p></Card>;
}
