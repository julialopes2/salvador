-- Execute como administrador no SQL Editor, APÓS substituir pelo e-mail da SUA conta autenticada.
-- Não publique este arquivo preenchido com dados pessoais.
INSERT INTO public.sc_moderators(user_id)
SELECT id FROM auth.users WHERE lower(email)=lower('SEU_EMAIL_CADASTRADO')
ON CONFLICT DO NOTHING;
SELECT count(*) AS moderadores_cadastrados FROM public.sc_moderators;
