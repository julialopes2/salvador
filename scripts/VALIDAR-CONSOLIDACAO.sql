-- Validação administrativa, sem modificar dados. Testes entre contas são adicionais.
SELECT source_kind,year,count(DISTINCT neighborhood_key) AS bairros,sum(count) AS registros_com_hora,sum(unknown_hours)/4 AS registros_sem_hora FROM public.sc_occurrence_counts GROUP BY 1,2;
SELECT count(*) AS locais, count(*) FILTER (WHERE photo_url IS NOT NULL) AS fotos, count(*) FILTER (WHERE latitude IS NOT NULL AND longitude IS NOT NULL) AS com_coordenadas FROM public.tourist_places WHERE statistical_region IS NOT NULL AND is_published;
SELECT tablename,rowsecurity FROM pg_tables WHERE schemaname='public' AND (tablename LIKE 'sc\_%' OR tablename IN ('profiles','travel_preferences','itineraries','itinerary_contents','payments','analytics_events','tourist_places','risk_areas','safety_alerts')) ORDER BY 1;
SELECT policyname,tablename,roles,cmd,qual FROM pg_policies WHERE schemaname='public' AND tablename IN ('payments','itinerary_contents','sc_posts','sc_comments');
SELECT payment_provider,status,count(*) AS quantidade FROM public.payments GROUP BY 1,2;
SELECT count(*) AS moderadores FROM public.sc_moderators;
