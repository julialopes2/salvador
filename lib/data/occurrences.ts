import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { SupabaseClient } from '@supabase/supabase-js';
export const publicDb = supabase as unknown as SupabaseClient;
export type Count = {source_kind:'veiculos'|'mortes_violentas';year:number;neighborhood:string;neighborhood_key:string;period:string;count:number;known_total:number;unknown_hours:number;source_url:string};
export const regionKey=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function useCounts(){return useQuery({queryKey:['sc-occurrence-counts'],enabled:typeof window!=='undefined',queryFn:async()=>{let all:Count[]=[];for(let i=0;i<5000;i+=500){const {data,error}=await publicDb.from('sc_occurrence_counts').select('*').order('source_kind').order('year').order('neighborhood_key').order('period').range(i,i+499);if(error)throw error;all.push(...(data as Count[]));if(!data||data.length<500)return all;}throw Error('Limite de leitura atingido.');},staleTime:60000,retry:1});}
export const PERIODS=[{id:'madrugada',label:'Madrugada',range:'00–06h'},{id:'manha',label:'Manhã',range:'06–12h'},{id:'tarde',label:'Tarde',range:'12–18h'},{id:'noite',label:'Noite',range:'18–24h'}];
export function matchingCounts(rows:Count[],region:string,kind:Count['source_kind']){return rows.filter(r=>r.neighborhood_key===regionKey(region)&&r.source_kind===kind&&r.year===2025);}
export function incidence(row?:Count){if(!row||row.known_total<20||row.unknown_hours/(row.known_total+row.unknown_hours)>.2)return {label:'Amostra insuficiente',color:'#94a3b8'};const share=row.count/row.known_total;return share>=.35?{label:'Maior concentração histórica',color:'#b45309'}:share<=.15?{label:'Menor concentração histórica',color:'#4f83ab'}:{label:'Concentração intermediária',color:'#64748b'};}
