/**
 * Contratos de integração. Cada serviço devolve um resultado tipado.
 * Enquanto a integração real não existir, o serviço responde "not_configured"
 * — nunca um sucesso simulado.
 */
export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "not_configured" | "error"; message: string };

export const notConfigured = (what: string): ServiceResult<never> => ({
  ok: false,
  reason: "not_configured",
  message: `${what} ainda aguarda integração. Nenhuma ação foi realizada.`,
});
