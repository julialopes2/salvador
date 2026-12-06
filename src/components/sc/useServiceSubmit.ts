import { useState } from "react";
import type { ServiceResult } from "@/lib/services/types";

/** Estado de envio comum: carregando, erro e aviso de integração pendente. */
export function useServiceSubmit<T>() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<ServiceResult<T>>, onOk: (d: T) => void) => {
    setLoading(true);
    setError(null);
    try {
      const r = await fn();
      if (r.ok) onOk(r.data);
      else setError(r.message);
    } catch {
      setError("Não foi possível concluir agora. Verifique sua conexão e tente novamente.");
    } finally {
      setLoading(false);
    }
  };
  return { loading, error, run };
}
