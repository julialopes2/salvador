CREATE TABLE IF NOT EXISTS public.sc_occurrence_counts (
 source_kind text NOT NULL CHECK(source_kind IN ('veiculos','mortes_violentas')), year int NOT NULL CHECK(year BETWEEN 2000 AND 2100),
 neighborhood text NOT NULL, neighborhood_key text NOT NULL, period text NOT NULL CHECK(period IN ('madrugada','manha','tarde','noite')),
 count int NOT NULL CHECK(count >= 0), known_total int NOT NULL CHECK(known_total >= count), unknown_hours int NOT NULL CHECK(unknown_hours >= 0),
 source_url text NOT NULL CHECK(source_url LIKE 'https://www.ba.gov.br/ssp/%'), imported_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(source_kind,year,neighborhood_key,period)
);
ALTER TABLE public.sc_occurrence_counts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sc_occurrence_counts FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.sc_occurrence_counts TO anon,authenticated;
GRANT ALL ON public.sc_occurrence_counts TO service_role;
DROP POLICY IF EXISTS sc_counts_read ON public.sc_occurrence_counts;
CREATE POLICY sc_counts_read ON public.sc_occurrence_counts FOR SELECT TO anon,authenticated USING (true);
-- Replace one complete, reviewed source/year atomically. No individual records are stored.
CREATE OR REPLACE FUNCTION public.sc_replace_counts(p_kind text,p_year int,p_rows jsonb) RETURNS int LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE n int; BEGIN
 IF jsonb_typeof(p_rows)<>'array' OR jsonb_array_length(p_rows)=0 THEN RAISE EXCEPTION 'Base vazia'; END IF;
 DELETE FROM public.sc_occurrence_counts WHERE source_kind=p_kind AND year=p_year;
 INSERT INTO public.sc_occurrence_counts(source_kind,year,neighborhood,neighborhood_key,period,count,known_total,unknown_hours,source_url)
 SELECT p_kind,p_year,r.neighborhood,r.neighborhood_key,r.period,r.count,r.known_total,r.unknown_hours,r.source_url
 FROM jsonb_to_recordset(p_rows) AS r(neighborhood text,neighborhood_key text,period text,count int,known_total int,unknown_hours int,source_url text);
 GET DIAGNOSTICS n=ROW_COUNT; RETURN n; END $$;
REVOKE ALL ON FUNCTION public.sc_replace_counts(text,int,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sc_replace_counts(text,int,jsonb) TO service_role;
