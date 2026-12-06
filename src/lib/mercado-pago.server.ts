import { z } from "zod";

const orderSchema = z.object({
  id: z.string().min(1).max(180),
  external_reference: z.string(),
  currency: z.string(),
  total_amount: z.union([z.string(), z.number()]),
  total_paid_amount: z.union([z.string(), z.number()]).optional(),
  checkout_url: z.string().optional(),
  status: z.string(),
  status_detail: z.string().optional(),
});
export type MPOrder = z.infer<typeof orderSchema>;

async function request(path: string, init: RequestInit = {}): Promise<MPOrder> {
  const token = process.env["MERCADO_PAGO_ACCESS_TOKEN"]?.trim();
  if (!token) throw new Error("Configure MERCADO_PAGO_ACCESS_TOKEN no servidor.");
  const response = await fetch(`https://api.mercadopago.com/v1/orders${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "Content-Type": "application/json", ...init.headers },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    // Não registre corpo, token ou dados de comprador no log.
    console.error("[Mercado Pago] HTTP", response.status);
    throw new Error(`Mercado Pago retornou HTTP ${response.status}. Verifique as credenciais do ambiente configurado e a API de Orders.`);
  }
  return orderSchema.parse(await response.json());
}

export function createOrder(reference: string) {
  // Sem URL de retorno local: o comprador retorna à aba original após o teste.
  return request("", { method: "POST", headers: { "X-Idempotency-Key": reference }, body: JSON.stringify({
    type: "online", processing_mode: "manual", total_amount: "1.00", external_reference: reference,
    items: [{ title: "Roteiro digital personalizado - Salvador Connect", unit_price: "1.00", quantity: 1 }],
    expiration_time: "P1D",
  }) });
}
export function getOrder(id: string) { return request(`/${encodeURIComponent(id)}`); }

export type PaymentMode = "test" | "live";
export function paymentMode(): PaymentMode | "disabled" { const mode=process.env["MERCADO_PAGO_MODE"]; return mode === "live" ? "live" : mode === "disabled" ? "disabled" : "test"; }
export function providerFor(mode: PaymentMode) { return mode === "live" ? "mercado_pago_live" : "mercado_pago_test"; }
export function validateOrder(order: MPOrder, reference: string, mode: PaymentMode, expectedId?: string) {
  if (!(mode === "test" ? /^ORDTST[A-Za-z0-9]+$/.test(order.id) : /^ORD(?!TST)[A-Za-z0-9]+$/.test(order.id)) || (expectedId && order.id !== expectedId) || order.external_reference !== reference || order.currency !== "BRL" || Number(order.total_amount) !== 1) {
    throw new Error("A order não corresponde ao ambiente e pagamento de R$ 1,00 esperados. Nenhum roteiro foi liberado.");
  }
}
export function checkoutUrl(order: MPOrder) {
  const url = new URL(order.checkout_url ?? "");
  if (url.protocol !== "https:" || !["mercadopago.com.br", "www.mercadopago.com.br"].includes(url.hostname) || url.username || url.password) throw new Error("Endereço de checkout inválido.");
  return url.href;
}
export function isAccredited(order: MPOrder) {
  return order.status === "processed" && order.status_detail === "accredited" && Number(order.total_paid_amount) === 1;
}
