import type { Database } from "@/integrations/supabase/types";
type Pref = Database["public"]["Tables"]["travel_preferences"]["Row"];
const groups = [
  ["Barra", "Praias & Litoral", "Farol da Barra", "Porto da Barra"],
  ["Centro Histórico", "História & Arquitetura|Artesanato Local|Música & Carnaval", "Largo do Pelourinho", "Praça da Sé"],
  ["Comércio", "História & Arquitetura|Artesanato Local", "Mercado Modelo", "Praça Cairu"],
  ["Rio Vermelho", "Gastronomia Baiana|Vida Noturna|Música & Carnaval", "Largo de Santana", "Largo da Mariquita"],
  ["Bonfim e Ribeira", "Religiosidade & Fé|Gastronomia Baiana", "Basílica do Senhor do Bonfim", "Orla da Ribeira"],
  ["Itapuã", "Praias & Litoral|Música & Carnaval", "Farol de Itapuã", "Praia de Itapuã"],
  ["Santo Antônio Além do Carmo", "História & Arquitetura|Gastronomia Baiana", "Largo do Santo Antônio", "Forte da Capoeira (área externa)"],
  ["Ondina", "Praias & Litoral", "Orla de Ondina", "Praia de Ondina"],
];
export function localItinerary(p: Pref) {
  const score = (g: string[]) => p.interests.filter(i => g[1]!.split("|").includes(i)).length * 3 + (p.starting_location?.toLowerCase().includes(g[0]!.toLowerCase()) ? 2 : 0);
  const ranked = [...groups].sort((a,b) => score(b)-score(a));
  const safety = p.safety_preferences as {avoidNight?:boolean;litRoutes?:boolean;supportPoints?:boolean};
  const periods = p.available_hours.filter(h => h !== "Noite" || !safety?.avoidNight);
  const times = periods.includes("Manhã") ? ["09:00","11:30"] : periods.includes("Tarde") ? ["14:00","16:00"] : periods.includes("Noite") ? ["18:00","19:30"] : ["09:00","11:30"];
  const transport = p.transport_preferences.join(", ") || "transporte a combinar";
  const food = p.food_preferences.join(", ") || "sem preferência";
  const daily = p.budget_brl / p.trip_duration;
  const days = Array.from({length:p.trip_duration}, (_,i) => {
    const g = ranked[i % ranked.length]!;
    const travel = Math.round(Math.min(daily*0.4, p.travelers_count*25)*100)/100;
    const meal = Math.floor(Math.min(Math.max(0,daily-travel),p.travelers_count*45)*100)/100;
    const note = `Deslocamento preferido: ${transport}. Confirme acesso, horários, preços e condições locais; prefira vias movimentadas. ${safety?.avoidNight && !periods.length ? "Sugestão diurna para respeitar a opção de evitar a noite. " : ""}${p.traveler_profile.includes("mobilidade") ? "Confirme acessibilidade e inclua pausas. " : ""}Valor é reserva estimada do grupo, não tarifa oficial.`;
    return {day:i+1,title:`Passeio por ${g[0]}`,stops:[
      {time:times[0]!,place:g[2]!,note:note.slice(0,500),cost_brl:travel},
      {time:times[1]!,place:g[3]!,note:`Passeio e pausa para alimentação conforme sua preferência: ${food}. Confira cardápio e transporte de retorno; orçamento limitado pode exigir ajustes. Valores são estimativas, sem garantia de disponibilidade ou segurança.`.slice(0,500),cost_brl:meal}
    ]};
  });
  const content={days};
  return {content,preview:days.map(({day,title})=>({day,title})),total:Math.round(days.reduce((a,d)=>a+d.stops.reduce((b,s)=>b+s.cost_brl,0),0)*100)/100};
}
