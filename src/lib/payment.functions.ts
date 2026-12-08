import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import type { ServiceResult } from "./services/types";
import type { CheckoutSession, PaymentStatus } from "./services/payments";

type Payment = Database["public"]["Tables"]["payments"]["Row"];
export const getPaymentMode = createServerFn({ method: "GET" }).handler(async () => { const mp = await import("./mercado-pago.server"); return mp.paymentMode(); });
const schema = z.object({ itineraryId: z.string().uuid() });
const startSchema = schema.extend({mode:z.enum(["test","live"])});
const failure = (e: unknown): ServiceResult<never> => ({ ok: false, reason: "error", message: e instanceof Error && !(e instanceof z.ZodError) ? e.message.slice(0,240) : "Não foi possível consultar o Mercado Pago." });

export const startPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).inputValidator((d) => startSchema.parse(d))
  .handler(async ({ data, context }): Promise<ServiceResult<CheckoutSession>> => {
    try {
      const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
      const mp = await import("./mercado-pago.server");
      const mode=mp.paymentMode(); if(mode==="disabled") throw new Error("Pagamentos temporariamente indisponíveis."); const PROVIDER=mp.providerFor(mode);
      if (mode!==data.mode) throw new Error("O ambiente de pagamento mudou. Atualize a página antes de continuar.");
      const { data: row, error } = await context.supabase.from("itineraries").select("id,preview_content,generation_status").eq("id",data.itineraryId).eq("user_id",context.userId).maybeSingle();
      if (error || !row || !Array.isArray(row.preview_content) || !row.preview_content.length || row.generation_status !== "awaiting_payment") throw new Error("Gere a prévia de um roteiro próprio antes de pagar.");
      const { data: content, error: contentError } = await admin.from("itinerary_contents").select("itinerary_id").eq("itinerary_id",row.id).maybeSingle();
      if (contentError || !content) throw new Error("Roteiro completo ainda não disponível.");
      const findActive = () => admin.from("payments").select("*").eq("itinerary_id",row.id).eq("user_id",context.userId).eq("payment_provider",PROVIDER).in("status",["pending","paid"]).maybeSingle();
      let { data: payment, error: lookupError } = await findActive();
      if (lookupError) throw new Error("Não foi possível consultar a cobrança.");
      if (!payment) {
        const id = crypto.randomUUID();
        const result = await admin.from("payments").insert({id,user_id:context.userId,itinerary_id:row.id,payment_provider:PROVIDER,provider_payment_id:`local:${id}`,amount_cents:100,currency:"BRL",status:"pending"}).select("*").single();
        if (result.error?.code === "23505") {
          const retry = await findActive(); payment = retry.data;
        } else if (result.error) throw new Error("Não foi possível reservar a cobrança. Execute o SQL complementar.");
        else payment = result.data;
      }
      if (!payment || payment.payment_provider !== PROVIDER) throw new Error("Cobrança incompatível com o ambiente configurado.");
      if (payment.status === "paid") throw new Error("Roteiro já pago. Abra a verificação de pagamento.");
      const local = payment.provider_payment_id.startsWith("local:");
      const pref = local
        ? await mp.createPreference(payment.id, row.id)
        : await mp.getPreference(payment.provider_payment_id);

      mp.validatePreference(pref, payment.id);

      if (local) {
        const { data: saved, error: saveError } = await admin
          .from("payments")
          .update({provider_payment_id: pref.id})
          .eq("id", payment.id)
          .eq("provider_payment_id", `local:${payment.id}`)
          .select("id")
          .maybeSingle();

        if (saveError || !saved) {
          throw new Error("Atualize a consulta da cobranca.");
        }
      }

      if (await mp.confirmedPreferencePayment(pref, payment.id)) {
        throw new Error("Pagamento de teste confirmado. Clique em verificar pagamento.");
      }

      return {
        ok: true,
        data: {
          id: pref.id,
          checkoutUrl: mp.preferenceCheckoutUrl(pref),
          mode
        }
      };
    } catch(e) { return failure(e); }
  });

export const checkPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).inputValidator((d) => schema.parse(d))
  .handler(async ({ data, context }): Promise<ServiceResult<PaymentStatus | null>> => {
    try {
      const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
      const mp = await import("./mercado-pago.server");
      const mode=mp.paymentMode(); if(mode==="disabled") throw new Error("Pagamentos temporariamente indisponíveis."); const PROVIDER=mp.providerFor(mode);
      const { data: row, error } = await context.supabase.from("itineraries").select("id").eq("id",data.itineraryId).eq("user_id",context.userId).maybeSingle();
      if (error || !row) throw new Error("Roteiro não encontrado.");
      const { data: rows, error: payError } = await admin.from("payments").select("*").eq("itinerary_id",row.id).eq("user_id",context.userId).eq("payment_provider",PROVIDER).order("created_at",{ascending:false});
      if (payError) throw new Error("Não foi possível consultar o pagamento.");
      const payment: Payment | undefined = rows?.find(p=>p.status === "paid") ?? rows?.find(p=>p.status === "pending") ?? rows?.[0];
      if (!payment) return {ok:true,data:null};
      if (payment.provider_payment_id.startsWith("local:")) return {ok:true,data:"pending"};
      const pref = await mp.getPreference(
        payment.provider_payment_id
      );

      const confirmed = await mp.confirmedPreferencePayment(
        pref, payment.id
      );

      // Confirmacao de teste: nao registrar receita nem liberar
      // conteudo comercial no banco de dados.
      return {
        ok: true,
        data: confirmed ? "paid" : "pending"
      };
    } catch(e) { return failure(e); }
  });
