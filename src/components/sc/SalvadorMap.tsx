import { useEffect, useRef, useState } from "react";
import type { Area } from "@/lib/data/public-tourism";
import type { Map as LeafletMap, LayerGroup } from "leaflet";
import "leaflet/dist/leaflet.css";

// Leaflet uses window; load it only in the browser (TanStack Start also renders on the server).
export type MapPoint = Pick<Area,"id"|"area_name"|"latitude"|"longitude"> & {color?:string;note?:string};
export function SalvadorMap({ areas, selectedId, onSelect }: { areas: MapPoint[]; selectedId?: string; onSelect: (id: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const pins = useRef<LayerGroup | null>(null);
  const select = useRef(onSelect);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { select.current = onSelect; }, [onSelect]);
  useEffect(() => {
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    void import("leaflet").then(L => {
      if (cancelled || !host.current) return;
      const instance = L.map(host.current, { scrollWheelZoom: false }).setView([-12.971, -38.47], 12);
      map.current = instance;
      const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19,
      });
      tiles.on("tileerror", () => { if (!cancelled) setFailed(true); });
      tiles.addTo(instance);
      pins.current = L.layerGroup().addTo(instance);
      if (typeof ResizeObserver !== "undefined") { observer = new ResizeObserver(() => instance.invalidateSize()); observer.observe(host.current); }
      setReady(true);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; observer?.disconnect(); map.current?.remove(); map.current = null; pins.current = null; };
  }, []);
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    void import("leaflet").then(L => {
      if (cancelled || !pins.current) return;
      pins.current.clearLayers();
      for (const a of areas) {
        if (a.latitude == null || a.longitude == null) continue;
        const selected = a.id === selectedId;
        // Neutral markers: selection is not a safety classification.
        const marker = L.circleMarker([a.latitude, a.longitude], { radius: selected ? 11 : 8, color: selected ? "#004163" : (a.color??"#475569"), fillColor: a.color??"#94a3b8", fillOpacity: .9, weight: 3 });
        const label = document.createElement("span"); label.textContent = a.area_name + (a.note ? ` · ${a.note}` : "");
        marker.bindTooltip(label, { direction: "top" });
        marker.on("click", () => select.current(a.id)); marker.addTo(pins.current);
      }
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [areas, selectedId, ready]);
  return <div className="space-y-2">
    <div ref={host} aria-label="Mapa geográfico de Salvador, com marcadores de referência das regiões" className="relative z-0 h-[380px] w-full overflow-hidden rounded-3xl border border-border bg-surface sm:h-[460px]" />
    {failed && <p role="status" className="text-sm text-muted-foreground">Parte do mapa pode não carregar. Use a lista de regiões ou <a className="underline" href="https://www.openstreetmap.org/#map=12/-12.971/-38.470" target="_blank" rel="noopener noreferrer">abra o OpenStreetMap</a>.</p>}
    <p className="text-xs text-muted-foreground">Marcadores de referência e atrações com coordenadas revisadas. As cores representam o número de registros do bairro no período escolhido, não uma escala de segurança nem o local exato da ocorrência. Cinza: sem dados de horário. Zero na base não significa risco zero.</p>
  </div>;
}
