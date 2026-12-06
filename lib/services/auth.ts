import { supabase } from "@/integrations/supabase/client";
import type { ServiceResult } from "./types";

export type Profile = { id: string; full_name: string | null; avatar_url: string | null; preferred_language: string };

const authError = (msg: string): ServiceResult<never> => {
  const m = msg.toLowerCase();
  let message = "Não foi possível concluir. Tente novamente.";
  if (m.includes("invalid login")) message = "E-mail ou senha incorretos.";
  else if (m.includes("email not confirmed")) message = "Confirme seu e-mail pelo link que enviamos antes de entrar.";
  else if (m.includes("already registered") || m.includes("already exists")) message = "Este e-mail já possui cadastro. Tente entrar.";
  else if (m.includes("rate limit") || m.includes("too many")) message = "Muitas tentativas. Aguarde alguns minutos.";
  else if (m.includes("password")) message = "Senha não aceita. Use ao menos 8 caracteres e evite senhas comuns.";
  return { ok: false, reason: "error", message };
};

/** Autenticação real via Lovable Cloud (e-mail e senha). */
export const authService = {
  async signIn(input: { email: string; password: string }): Promise<ServiceResult<null>> {
    const { error } = await supabase.auth.signInWithPassword(input);
    return error ? authError(error.message) : { ok: true, data: null };
  },
  /** Retorna needsConfirmation=true quando o e-mail ainda precisa ser confirmado. */
  async signUp(input: { name: string; email: string; password: string; redirectPath?: string }): Promise<ServiceResult<{ needsConfirmation: boolean }>> {
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: { data: { full_name: input.name }, emailRedirectTo: window.location.origin + (input.redirectPath ?? "/inicio") },
    });
    if (error) return authError(error.message);
    return { ok: true, data: { needsConfirmation: !data.session } };
  },
  async requestPasswordReset(email: string): Promise<ServiceResult<null>> {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/redefinir-senha` });
    return error ? authError(error.message) : { ok: true, data: null };
  },
  async updatePassword(password: string): Promise<ServiceResult<null>> {
    const { error } = await supabase.auth.updateUser({ password });
    return error ? authError(error.message) : { ok: true, data: null };
  },
  async getProfile(userId: string): Promise<Profile | null> {
    const { data } = await supabase.from("profiles").select("id, full_name, avatar_url, preferred_language").eq("id", userId).maybeSingle();
    return data;
  },
  async updateProfile(userId: string, patch: { full_name: string; preferred_language: string }): Promise<ServiceResult<null>> {
    const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
    return error ? { ok: false, reason: "error", message: "Não foi possível salvar o perfil." } : { ok: true, data: null };
  },
};
