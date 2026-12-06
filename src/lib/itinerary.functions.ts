import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Cria o roteiro (sem conteúdo de IA) a partir de preferências do próprio usuário.
 * O navegador não tem permissão de escrita em itineraries; só o servidor cria.
 */
export const createItineraryDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ preferencesId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: prefs, error } = await context.supabase
      .from("travel_preferences")
      .select("id, trip_duration")
      .eq("id", data.preferencesId)
      .maybeSingle();
    if (error || !prefs) throw new Error("Preferências não encontradas.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await supabaseAdmin
      .from("itineraries")
      .select("id")
      .eq("user_id", context.userId)
      .eq("preferences_id", prefs.id)
      .maybeSingle();
    if (existing) return { id: existing.id };

    const { data: row, error: insErr } = await supabaseAdmin
      .from("itineraries")
      .insert({
        user_id: context.userId,
        preferences_id: prefs.id,
        title: `Salvador em ${prefs.trip_duration} ${prefs.trip_duration === 1 ? "dia" : "dias"}`,
        generation_status: "awaiting_payment",
      })
      .select("id")
      .single();
    if (insErr || !row) throw new Error("Não foi possível criar o roteiro.");
    return { id: row.id };
  });

/** Gera somente no servidor. O navegador recebe apenas os temas dos dias. */
export const generateItineraryPreview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ itineraryId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const previewSchema = z.array(z.object({day:z.number().int(),title:z.string()})).min(1);
    const { data: row, error } = await context.supabase.from("itineraries")
      .select("id, preferences_id, preview_content").eq("id", data.itineraryId).eq("user_id",context.userId).maybeSingle();
    if (error || !row) return { ok: false as const, message: "Roteiro não encontrado." };
    const cached = previewSchema.safeParse(row.preview_content);
    if (cached.success) return { ok: true as const, preview: cached.data };
    if (!row.preferences_id) return { ok: false as const, message: "Preferências não encontradas. Crie outro roteiro." };
    const { data: prefs, error: prefsError } = await context.supabase.from("travel_preferences").select("*").eq("id",row.preferences_id).eq("user_id",context.userId).maybeSingle();
    if (prefsError || !prefs) return { ok: false as const, message: "Preferências não encontradas." };
    if (!process.env["GEMINI_API_KEY"]) return { ok: false as const, message: "Configure GEMINI_API_KEY no servidor." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: claimed, error: claimError } = await supabaseAdmin.rpc("sc_claim_ai_generation", { p_itinerary: row.id, p_user: context.userId });
    if (claimError) { console.error("[AI] Falha ao reservar geração", claimError.code); return { ok: false as const, message: "Não foi possível reservar a geração. Verifique o SQL de integração." }; }
    if (claimed !== "ok") return { ok: false as const, message: claimed === "limit" ? "Limite diário de gerações atingido. Tente amanhã." : "Roteiro em processamento ou já gerado. Atualize a página e tente novamente." };
    try {
      const { generateItinerary } = await import("./gemini.server");
      const result = await generateItinerary(prefs);
      const { error: contentError } = await supabaseAdmin.from("itinerary_contents").upsert({ itinerary_id: row.id, full_content: result.content, cost_estimate: { total_brl: result.total, estimated: true } }, { onConflict: "itinerary_id" });
      if (contentError) throw new Error("Não foi possível gravar o conteúdo do roteiro.");
      const { error: updateError } = await supabaseAdmin.from("itineraries").update({ preview_content: result.preview, generation_status: "awaiting_payment" }).eq("id",row.id).eq("user_id",context.userId);
      if (updateError) throw new Error("Não foi possível gravar a prévia.");
      return { ok: true as const, preview: result.preview };
    } catch (e) {
      await supabaseAdmin.from("itineraries").update({generation_status:"failed"}).eq("id",row.id).eq("user_id",context.userId);
      const message = e instanceof Error && !(e instanceof z.ZodError) && ! (e instanceof SyntaxError) ? e.message : "A IA devolveu um formato inválido. Tente novamente.";
      return {ok:false as const, message: message.slice(0,220)};
    }
  });
