import { getUnlockedContent } from "../payment.functions";
import { supabase } from "@/integrations/supabase/client";
import { notConfigured, type ServiceResult } from "./types";
import type { ItineraryPreferences } from "../itinerary-schema";
import type { Database } from "@/integrations/supabase/types";

export type ItineraryDay = { day: number; title: string; stops: { time: string; place: string; note: string; cost_brl?: number }[] };
export type ItineraryRow = Pick<Database["public"]["Tables"]["itineraries"]["Row"], "id" | "title" | "generation_status" | "created_at" | "preferences_id"> & { preview_content?: Database["public"]["Tables"]["itineraries"]["Row"]["preview_content"] };
export type FullContent = { days: ItineraryDay[]; demo?: boolean };

export const GENERATION_LABEL: Record<ItineraryRow["generation_status"], string> = {
  awaiting_payment: "Aguardando pagamento",
  awaiting_generation: "Aguardando geração",
  generating: "Gerando",
  ready: "Pronto",
  failed: "Falha na geração",
};

export const itineraryService = {
  /** IA ainda não integrada: nenhuma prévia é gerada. */
  async generatePreview(_prefs: ItineraryPreferences): Promise<ServiceResult<ItineraryDay[]>> {
    return notConfigured("A geração de roteiros por IA");
  },

  async savePreferences(userId: string, p: ItineraryPreferences): Promise<ServiceResult<{ id: string }>> {
    const { data, error } = await supabase
      .from("travel_preferences")
      .insert({
        user_id: userId,
        start_date: p.startDate,
        trip_duration: p.days,
        travelers_count: p.travelers,
        budget_brl: p.budget,
        traveler_profile: p.profile,
        interests: p.interests,
        food_preferences: p.foods,
        available_hours: p.periods,
        transport_preferences: p.transports,
        starting_location: p.lodging || null,
        safety_preferences: p.safety,
      })
      .select("id")
      .single();
    if (error || !data) return { ok: false, reason: "error", message: "Não foi possível salvar suas preferências." };
    return { ok: true, data };
  },

  async listSaved(): Promise<ServiceResult<ItineraryRow[]>> {
    const { data, error } = await supabase
      .from("itineraries")
      .select("id, title, generation_status, created_at, preferences_id, preview_content")
      .order("created_at", { ascending: false });
    if (error) return { ok: false, reason: "error", message: "Não foi possível carregar seus roteiros." };
    return { ok: true, data: data ?? [] };
  },

  async get(id: string): Promise<ServiceResult<ItineraryRow | null>> {
    const { data, error } = await supabase.from("itineraries").select("id, title, generation_status, created_at, preferences_id, preview_content").eq("id", id).maybeSingle();
    if (error) return { ok: false, reason: "error", message: "Não foi possível carregar o roteiro." };
    return { ok: true, data };
  },

  /** O banco só devolve o conteúdo ao dono com pagamento confirmado (RLS). */
  async getFullContent(id: string): Promise<ServiceResult<FullContent | null>> {
    try {
      const r=await getUnlockedContent({data:{itineraryId:id}});
      return r.ok ? {ok:true,data:r.data ? {...(r.data as FullContent),demo: "demo" in r && r.demo === true} : null} : r;
    } catch { return {ok:false,reason:"error",message:"Não foi possível carregar o roteiro."}; }
  },
};

const DRAFT_KEY = "sc:itinerary-draft";
const SAVED_KEY = "sc:itinerary-draft-saved";
/** Rascunho temporário e não sensível, mantido só durante o cadastro/login. */
export const draftStore = {
  save(p: ItineraryPreferences) {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(p));
    sessionStorage.removeItem(SAVED_KEY);
  },
  load(): ItineraryPreferences | null {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as ItineraryPreferences;
    } catch {
      return null;
    }
  },
  /** Roteiro já criado para este rascunho, por usuário. */
  savedFor(userId: string): string | null {
    const raw = sessionStorage.getItem(SAVED_KEY);
    if (!raw) return null;
    const [uid, itineraryId] = raw.split(":");
    return uid === userId && itineraryId ? itineraryId : null;
  },
  markSaved(userId: string, itineraryId: string) {
    sessionStorage.setItem(SAVED_KEY, `${userId}:${itineraryId}`);
  },
};
