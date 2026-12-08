import { supabase } from "@/integrations/supabase/client";
import type { ServiceResult } from "./types";
import { startPayment, checkPayment, getPaymentMode } from "../payment.functions";

export const ITINERARY_PRICE_CENTS = 100; // R$ 1,00 — pagamento único, sem assinatura
export const formatBRL = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export type PaymentStatus = "pending" | "paid" | "failed" | "cancelled" | "refunded";
export type PaymentMode = "test" | "live";
export type CheckoutSession = { id: string; checkoutUrl: string; mode: PaymentMode };

/**
 * Ponto de integração com o gateway de pagamento.
 * A confirmação deve vir SEMPRE do servidor (webhook do gateway), nunca do navegador.
 */
export const paymentService = {
  async mode(): Promise<PaymentMode | "disabled"> { return getPaymentMode(); },
  async createCheckout(draftId: string, mode: PaymentMode = "test"): Promise<ServiceResult<CheckoutSession>> {
    try { return await startPayment({data:{itineraryId:draftId,mode}}); } catch { return {ok:false,reason:"error",message:"Não foi possível iniciar o checkout."}; }
  },
  async verify(itineraryId: string, paymentId?: string): Promise<ServiceResult<PaymentStatus | null>> {
    try { return await checkPayment({data:{itineraryId,...(paymentId ? {paymentId} : {})}}); } catch { return {ok:false,reason:"error",message:"Não foi possível verificar o pagamento."}; }
  },
  /** Lê o status gravado pelo servidor. O navegador não pode escrever em payments. */
  async getStatusForItinerary(itineraryId: string): Promise<ServiceResult<PaymentStatus | null>> {
    const { data, error } = await supabase
      .from("payments")
      .select("status")
      .eq("itinerary_id", itineraryId)
      .eq("payment_provider", "mercado_pago_live")
      .order("created_at", { ascending: false });
    if (error) return { ok: false, reason: "error", message: "Não foi possível verificar o pagamento." };
    const rows = data ?? [];
    if (rows.some((r) => r.status === "paid")) return { ok: true, data: "paid" };
    return { ok: true, data: rows[0]?.status ?? null };
  },
};

/** O roteiro completo só é liberado quando o servidor confirma o pagamento. */
export function canUnlockItinerary(status: PaymentStatus | null): boolean {
  return status === "paid";
}
