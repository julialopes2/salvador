import { describe, expect, it, vi, afterEach } from "vitest";
import { localItinerary } from "@/lib/itinerary-fallback.server";
import { confirmedPreferencePayment, paymentMode } from "@/lib/mercado-pago.server";
import type { Database } from "@/integrations/supabase/types";
type Pref = Database["public"]["Tables"]["travel_preferences"]["Row"];
const input: Pref={id:"p",user_id:"u",created_at:"",start_date:"2026-12-11",trip_duration:3,travelers_count:2,budget_brl:100,traveler_profile:"Casal",interests:["Praias & Litoral"],food_preferences:["Sem restrições"],available_hours:["Noite"],transport_preferences:["Caminhada"],starting_location:"Barra",safety_preferences:{avoidNight:true,litRoutes:true,supportPoints:true}};
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe("roteiro e checkout resilientes",()=>{
 it("gera de 1 a 15 dias e respeita a preferência de evitar a noite",()=>{
   for(let n=1;n<=15;n++) {const r=localItinerary({...input,trip_duration:n});expect(r.content.days).toHaveLength(n);expect(r.total).toBeLessThanOrEqual(input.budget_brl+0.01);expect(r.content.days.every(d=>d.stops.every(s=>s.time<"18:00"))).toBe(true);}
 });
 it("não permite usar a mesma credencial de teste para produção",()=>{
   vi.stubEnv("MERCADO_PAGO_MODE","live");vi.stubEnv("MERCADO_PAGO_PREFERENCES_TEST_ACCESS_TOKEN","same");vi.stubEnv("MERCADO_PAGO_PREFERENCES_LIVE_ACCESS_TOKEN","same");expect(paymentMode()).toBe("disabled");
 });
 it("confirma apenas pagamento de valor, referência, moeda e vendedor compatíveis",async()=>{
   vi.stubEnv("MERCADO_PAGO_MODE","test");vi.stubEnv("MERCADO_PAGO_PREFERENCES_TEST_ACCESS_TOKEN","test-token");
   const pref={id:"preference",external_reference:"reference",collector_id:99,init_point:"https://www.mercadopago.com.br/checkout",items:[{quantity:1,unit_price:1,currency_id:"BRL"}]};
   const pay={id:123,external_reference:"reference",collector_id:99,status:"approved",status_detail:"accredited",transaction_amount:1,currency_id:"BRL",transaction_amount_refunded:0,live_mode:true};
   for(const change of [{},{transaction_amount:2},{collector_id:98},{external_reference:"other"},{currency_id:"USD"},{status:"pending"},{transaction_amount_refunded:1}]) {
     vi.stubGlobal("fetch",vi.fn(async()=>new Response(JSON.stringify({...pay,...change}),{status:200})));
     expect(await confirmedPreferencePayment(pref,"reference","123")).toBe(Object.keys(change).length?null:"123");
   }
 });
});
