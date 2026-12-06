import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Place = Database["public"]["Tables"]["tourist_places"]["Row"] & {statistical_region?:string|null;photo_url?:string|null;photo_credit?:string|null;photo_source?:string|null;photo_license?:string|null};
export type Area = Database["public"]["Tables"]["risk_areas"]["Row"];
export type SafetyAlert = Database["public"]["Tables"]["safety_alerts"]["Row"];
export const CADASTUR = "https://www.gov.br/turismo/pt-br/acesso-a-informacao/acoes-e-programas/cadastur/cadastur";
export const SSP = "https://www.ba.gov.br/ssp/estatistica";
export const INEMA = "https://www.ba.gov.br/inema/meteorologia/alertas";

async function loadTourism() {
  const now = new Date().toISOString();
  const [places, areas, alerts] = await Promise.all([
    supabase.from("tourist_places").select("*").eq("is_published", true).order("name"),
    supabase.from("risk_areas").select("*").eq("is_published", true).order("area_name"),
    supabase.from("safety_alerts").select("*").eq("is_published", true).lte("valid_from", now)
      .or(`valid_until.is.null,valid_until.gt.${now}`).order("valid_from", { ascending: false }),
  ]);
  if (places.error || areas.error || alerts.error) throw new Error("Não foi possível consultar a base pública.");
  return { places: places.data ?? [], areas: areas.data ?? [], alerts: alerts.data ?? [] };
}
export function usePublicTourism() {
  return useQuery({ queryKey: ["public-tourism"], queryFn: loadTourism, enabled: typeof window !== "undefined", staleTime: 30_000, refetchInterval: 60_000, retry: 1 });
}
export function safeSource(url: string | null): string | undefined {
  try { const parsed = new URL(url ?? ""); return parsed.protocol === "https:" ? parsed.href : undefined; } catch { return undefined; }
}
export function mapsSearch(name: string, address?: string | null) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address ?? "Salvador, Bahia, Brasil"}`)}`;
}
export function searchText(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
export function activeAlerts(alerts: SafetyAlert[], areaId?: string) {
  const now = Date.now();
  return alerts.filter(a => Date.parse(a.valid_from) <= now && (!a.valid_until || Date.parse(a.valid_until) > now) && (!a.area_id || a.area_id === areaId));
}
