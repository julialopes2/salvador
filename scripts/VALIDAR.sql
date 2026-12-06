-- Inspeção administrativa; não simula testes autenticados entre dois usuários.
SELECT count(*) AS atracoes_da_lista FROM public.tourist_places WHERE statistical_region IS NOT NULL;
SELECT source_kind,year,count(DISTINCT neighborhood_key) AS bairros,sum(count) AS registros_com_hora FROM public.sc_occurrence_counts GROUP BY 1,2;
SELECT category,count(*) AS subtemas FROM public.sc_topics GROUP BY 1 ORDER BY 1;
SELECT tablename,rowsecurity FROM pg_tables WHERE schemaname='public' AND (tablename LIKE 'sc\_%' OR tablename='tourist_places') ORDER BY 1;
SELECT grantee,table_name,privilege_type FROM information_schema.role_table_grants WHERE table_schema='public' AND table_name IN ('sc_posts','sc_comments','sc_members','sc_reports','sc_rate','sc_moderators','sc_notifications') AND grantee IN ('anon','authenticated','PUBLIC');
