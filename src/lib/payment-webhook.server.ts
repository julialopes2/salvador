import { createHmac, timingSafeEqual } from "node:crypto";
import * as mp from "./mercado-pago.server";
import { supabaseAdmin as admin } from "@/integrations/supabase/client.server";

export async function paymentWebhook(request: Request): Promise<Response> {
  const secret=process.env["MERCADO_PAGO_WEBHOOK_SECRET"]?.trim();
  const mode=mp.paymentMode();
  if (!secret || mode === "disabled") return new Response(null,{status:503});
  if(request.method!=="POST") return new Response(null,{status:405});
  const url=new URL(request.url);
  const id=url.searchParams.get("data.id") ?? "";
  const requestId=request.headers.get("x-request-id") ?? "";
  const signature=request.headers.get("x-signature") ?? "";
  const ts=signature.match(/(?:^|,)\s*ts=(\d+)(?:,|$)/)?.[1];
  const v1=signature.match(/(?:^|,)\s*v1=([a-f0-9]{64})(?:,|$)/i)?.[1];
  if(!/^\d{1,30}$/.test(id)||!requestId||!ts||!v1) return new Response(null,{status:401});
  const expected=createHmac("sha256",secret).update(`id:${id};request-id:${requestId};ts:${ts};`).digest();
  if(!timingSafeEqual(expected,Buffer.from(v1,"hex"))) return new Response(null,{status:401});
  try {
    const body=await request.json();
    if(body.type!=="payment") return new Response(null,{status:200});
    const pay=await mp.preferencesRequest(`/v1/payments/${id}`);
    const ref=String(pay.external_reference??"");
    if(!/^[0-9a-f-]{36}$/i.test(ref)||String(pay.id)!==id||pay.transaction_amount!==1||pay.currency_id!=="BRL"||(mode==="live"&&pay.live_mode!==true)) return new Response(null,{status:200});
    const {data:row,error}=await admin.from("payments").select("*").eq("id",ref).eq("payment_provider",mp.providerFor(mode)).maybeSingle();
    if(error) throw error;
    if(!row) return new Response(null,{status:200});
    if(row.status==="paid"&&row.provider_payment_id===`payment:${id}`&&(pay.status==="refunded"||pay.status==="charged_back"||Number(pay.transaction_amount_refunded??0)>0)) {
      const {error:e}=await admin.from("payments").update({status:"refunded"}).eq("id",row.id).eq("status","paid");
      if(e) throw e;
      return new Response(null,{status:200});
    }
    if(row.status!=="pending"||pay.status!=="approved") return new Response(null,{status:200});
    if(row.provider_payment_id.startsWith("local:")) return new Response(null,{status:503});
    const pref=await mp.getPreference(row.provider_payment_id);
    const verified=await mp.confirmedPreferencePayment(pref,row.id,id);
    if(verified) {
      const {error:e}=await admin.from("payments").update({status:"paid",paid_at:new Date().toISOString(),provider_payment_id:`payment:${verified}`}).eq("id",row.id).eq("status","pending");
      if(e) throw e;
      if(mode==="live") await admin.from("itineraries").update({generation_status:"ready"}).eq("id",row.itinerary_id).eq("user_id",row.user_id);
    }
    return new Response(null,{status:200});
  } catch { return new Response(null,{status:503}); }
}
