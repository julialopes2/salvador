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
export function paymentMode(): PaymentMode | "disabled" { const mode=process.env["MERCADO_PAGO_MODE"]; return mode === "live" && process.env["MERCADO_PAGO_PREFERENCES_LIVE_ACCESS_TOKEN"]?.trim() && process.env["MERCADO_PAGO_PREFERENCES_LIVE_ACCESS_TOKEN"]?.trim() !== process.env["MERCADO_PAGO_PREFERENCES_TEST_ACCESS_TOKEN"]?.trim() ? "live" : mode === "test" && process.env["MERCADO_PAGO_PREFERENCES_TEST_ACCESS_TOKEN"]?.trim() ? "test" : "disabled"; }
export function providerFor(mode: PaymentMode) { return mode === "live" ? "mercado_pago_live" : "mercado_pago_pref_test"; }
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


// Checkout Pro - Preferences API, ambiente de teste.
const preferenceSchema = z.object({
  id: z.string().min(1),
  external_reference: z.string(),
  collector_id: z.number(),
  init_point: z.string(),
  items: z.array(z.object({
    quantity: z.number(),
    unit_price: z.number(),
    currency_id: z.string(),
  })),
});

export async function preferencesRequest(path: string, init: RequestInit = {}) {
  const mode = paymentMode();
  const token = (mode === "live" ? process.env["MERCADO_PAGO_PREFERENCES_LIVE_ACCESS_TOKEN"] : process.env["MERCADO_PAGO_PREFERENCES_TEST_ACCESS_TOKEN"])?.trim();
  if (!token || mode === "disabled") {
    throw new Error("Ambiente de teste nao configurado.");
  }
  const r = await fetch(`https://api.mercadopago.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(mode === "test" && path === "/checkout/preferences"
          && init.method === "POST"
          ? {}
          : { Accept: "application/json" }),
      ...init.headers,
    },
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) {
    const stage = path.startsWith("/checkout/preferences") ? (init.method === "POST" ? "criar preferência" : "consultar preferência") : path.includes("/search?") ? "pesquisar pagamento" : "consultar pagamento";
    const body = await r.json().catch(() => ({}));
    const code = String(body?.code || body?.error || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0,80);
    console.error("[Mercado Pago]",stage,r.status,code,r.headers.get("x-request-id"));
    throw new Error(`Mercado Pago: ${stage} — HTTP ${r.status}${code ? ` (${code})` : ""}.`);
  }
  return r.json();
}

export async function createPreference(reference: string, itineraryId: string) {

  // CHECKOUT ORIGINAL DE TESTE
  // Mesmo formato da requisicao aprovada anteriormente.
  if (paymentMode() === "test") {
    return preferenceSchema.parse(
      await preferencesRequest("/checkout/preferences", {
        method: "POST",
        body: JSON.stringify({
          items: [{
            id: "roteiro-teste",
            title: "Salvador Connect - Roteiro",
            quantity: 1,
            currency_id: "BRL",
            unit_price: 1.00
          }],
          external_reference: reference
        })
      })
    );
  }


  const base = "https://salvador-connect.onrender.com";
  const id = encodeURIComponent(itineraryId);

  return preferenceSchema.parse(await preferencesRequest(
    "/checkout/preferences", {
      method: "POST",
      body: JSON.stringify({
        items: [{
          id: "roteiro-personalizado",
          title: "Roteiro digital personalizado - Salvador Connect",
          quantity: 1,
          currency_id: "BRL",
          unit_price: 1,
        }],
        external_reference: reference,
        back_urls: {
          success: `${base}/roteiro/confirmacao?id=${id}`,
          pending: `${base}/roteiro/confirmacao?id=${id}`,
          failure: `${base}/roteiro/checkout?id=${id}`,
        },
        auto_return: "approved",
        ...(process.env["MERCADO_PAGO_WEBHOOK_SECRET"]?.trim() ? { notification_url: `${base}/api/mercado-pago/webhook?source_news=webhooks` } : {}),
      }),
    }
  ));
}

export async function getPreference(id: string) {
  return preferenceSchema.parse(await preferencesRequest(
    `/checkout/preferences/${encodeURIComponent(id)}`
  ));
}

export function validatePreference(
  pref: z.infer<typeof preferenceSchema>,
  reference: string
) {
  const item = pref.items[0];
  if (
    pref.external_reference !== reference ||
    pref.items.length !== 1 ||
    item?.quantity !== 1 ||
    item?.unit_price !== 1 ||
    item?.currency_id !== "BRL"
  ) {
    throw new Error("Preferencia de pagamento incompatível.");
  }
}

export function preferenceCheckoutUrl(
  pref: z.infer<typeof preferenceSchema>
) {
  const url = new URL(pref.init_point);
  if (
    url.protocol !== "https:" ||
    !["mercadopago.com.br", "www.mercadopago.com.br"].includes(url.hostname) ||
    url.username || url.password
  ) throw new Error("Checkout invalido.");
  return url.href;
}

export async function confirmedPreferencePayment(
  pref: z.infer<typeof preferenceSchema>,
  reference: string,
  returnedId?: string
) {
  validatePreference(pref, reference);

  const query = new URLSearchParams({
    external_reference: reference,
    sort: "date_created",
    criteria: "desc",
    limit: "50",
  });

  const result = returnedId ? {results:[{id:returnedId,status:"approved"}]} : await preferencesRequest(
    `/v1/payments/search?${query}`
  );

  if (!Array.isArray(result.results)) {
    throw new Error("Resposta de pagamento invalida.");
  }

  for (const candidate of result.results) {
    if (candidate.status !== "approved") continue;

    const payment = await preferencesRequest(
      `/v1/payments/${encodeURIComponent(String(candidate.id))}`
    );

    if (
      String(payment.id) === String(candidate.id) &&
      payment.external_reference === reference &&
      payment.collector_id === pref.collector_id &&
      payment.status === "approved" &&
      payment.status_detail === "accredited" &&
      payment.transaction_amount === 1 &&
      payment.currency_id === "BRL" &&
      (paymentMode() !== "live" || payment.live_mode === true) &&
      Number(payment.transaction_amount_refunded ?? 0) === 0
    ) return String(payment.id);
  }

  return null;
}
