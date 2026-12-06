-- Executar uma única vez no projeto Salvador Connect. Reexecutável.
BEGIN;
-- Não remover dados já importados nem pagamentos existentes.
DROP INDEX IF EXISTS public.sc_payments_one_active_per_itinerary;
DROP INDEX IF EXISTS public.payments_one_paid_per_itinerary;
CREATE UNIQUE INDEX IF NOT EXISTS sc_payments_active_per_provider ON public.payments(itinerary_id,payment_provider) WHERE status IN ('pending','paid');
CREATE UNIQUE INDEX IF NOT EXISTS sc_one_real_paid ON public.payments(itinerary_id) WHERE status='paid' AND payment_provider='mercado_pago_live';
DROP POLICY IF EXISTS "Owner reads paid content" ON public.itinerary_contents;
CREATE POLICY "Owner reads paid content" ON public.itinerary_contents FOR SELECT TO authenticated USING (
 EXISTS(SELECT 1 FROM public.payments p WHERE p.itinerary_id=itinerary_contents.itinerary_id AND p.user_id=(select auth.uid()) AND p.status='paid' AND p.payment_provider='mercado_pago_live' AND p.amount_cents=100 AND p.currency='BRL')
 AND EXISTS(SELECT 1 FROM public.itineraries i WHERE i.id=itinerary_contents.itinerary_id AND i.user_id=(select auth.uid()))
);
REVOKE ALL ON public.payments,public.itinerary_contents FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.payments,public.itinerary_contents TO authenticated;
GRANT ALL ON public.payments,public.itinerary_contents TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.itinerary_contents ENABLE ROW LEVEL SECURITY;
-- Fotografias incorretas ou de contexto não suficientemente específico; manter atrações e dados.
UPDATE public.tourist_places SET photo_url=NULL,photo_credit=NULL,photo_source=NULL,photo_license=NULL WHERE id IN ('3d17fa16-b511-5d28-8f7b-1c968a5008cf', '49372997-40c4-5d3e-a70c-1b125b7b966e', '6283a9d0-24d1-597d-8823-684d8e767ba9', '75e8fd1b-dfc1-5774-adae-dfcd56492f94', '8033c1d8-951f-5641-bf3a-307322baecc2', 'd0757562-4eca-5f9a-bf4c-a8491529ad2b', 'd6d089d2-7b9a-5f96-8d3c-fa8433bbf02a', 'f5957f93-a56e-57c5-ad44-e44895a7bc30');
DO $$ BEGIN
 IF has_table_privilege('authenticated','public.payments','INSERT,UPDATE,DELETE') OR has_table_privilege('anon','public.payments','SELECT,INSERT,UPDATE,DELETE') OR has_table_privilege('authenticated','public.itinerary_contents','INSERT,UPDATE,DELETE') OR has_table_privilege('anon','public.itinerary_contents','SELECT') THEN RAISE EXCEPTION 'Permissões financeiras inseguras'; END IF;
 IF has_table_privilege('authenticated','public.sc_posts','SELECT,INSERT,UPDATE,DELETE') OR has_table_privilege('anon','public.sc_posts','SELECT,INSERT,UPDATE,DELETE') THEN RAISE EXCEPTION 'Acesso direto indevido ao fórum'; END IF;
END $$;
COMMIT;
SELECT source_kind,year,count(DISTINCT neighborhood_key) AS bairros,sum(count) AS registros_com_hora,sum(unknown_hours)/4 AS registros_sem_hora FROM public.sc_occurrence_counts GROUP BY 1,2;
SELECT count(*) AS locais_com_foto FROM public.tourist_places WHERE photo_url IS NOT NULL AND is_published;
SELECT payment_provider,status,count(*) FROM public.payments GROUP BY 1,2;
