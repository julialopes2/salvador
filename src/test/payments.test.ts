import { describe, expect, it } from "vitest";
import { canUnlockItinerary, formatBRL, ITINERARY_PRICE_CENTS, paymentService } from "@/lib/services/payments";

describe("desbloqueio do roteiro", () => {
  it("custa R$ 1,00", () => {
    expect(formatBRL(ITINERARY_PRICE_CENTS).replace(/\s/g, " ")).toBe("R$ 1,00");
  });
  it("só libera com pagamento confirmado", () => {
    expect(canUnlockItinerary("paid")).toBe(true);
    expect(canUnlockItinerary("pending")).toBe(false);
    expect(canUnlockItinerary("refunded")).toBe(false);
    expect(canUnlockItinerary(null)).toBe(false);
  });
  it("não cria cobrança simulada sem gateway", async () => {
    const r = await paymentService.createCheckout("x");
    expect(r.ok).toBe(false);
  });
});
