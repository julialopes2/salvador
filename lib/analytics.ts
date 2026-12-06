import { supabase } from "@/integrations/supabase/client";

/** Eventos de navegação. Eventos financeiros só podem ser gravados pelo servidor. */
export type ClientEvent = "site_visit" | "form_started" | "form_completed" | "preview_viewed" | "checkout_started" | "map_viewed" | "return_visit";

const SESSION_KEY = "sc:anon-session";

function anonId(): { id: string; returning: boolean } {
  let id = localStorage.getItem(SESSION_KEY);
  const returning = !!id;
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, id);
  }
  return { id, returning };
}

/** Metadados: apenas valores não pessoais (sem senha, e-mail, localização precisa). */
export async function track(event: ClientEvent, metadata: Record<string, string | number | boolean> = {}) {
  try {
    const { id } = anonId();
    const { data } = await supabase.auth.getSession();
    await supabase.from("analytics_events").insert({
      event_name: event,
      anonymous_session_id: id,
      user_id: data.session?.user.id ?? null,
      event_metadata: metadata,
    });
  } catch {
    // analytics nunca bloqueia a navegação
  }
}

export function trackVisit() {
  const key = "sc:visit-tracked";
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, "1");
  const { returning } = anonId();
  void track(returning ? "return_visit" : "site_visit");
}
