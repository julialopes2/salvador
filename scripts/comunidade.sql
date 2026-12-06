-- Community tables are private. Only narrowly scoped RPC functions expose public projections.
CREATE TABLE IF NOT EXISTS public.sc_topics(id text PRIMARY KEY,category text NOT NULL,label text NOT NULL);
INSERT INTO public.sc_topics VALUES
('praias','Turismo','Praias'),('pontos','Turismo','Pontos turísticos'),('passeios','Turismo','Passeios em grupo'),('experiencias','Turismo','Experiências'),('restaurantes','Gastronomia','Restaurantes'),('comida','Gastronomia','Comida baiana'),('golpes','Segurança','Golpes turísticos'),('prevencao','Segurança','Prevenção e orientações'),('eventos','Eventos','Eventos culturais'),('noite','Eventos','Vida noturna'),('transporte','Transporte','Mobilidade'),('economia','Transporte','Viagens econômicas') ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS public.sc_members(user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, nickname text NOT NULL CHECK(char_length(nickname) BETWEEN 2 AND 32));
CREATE TABLE IF NOT EXISTS public.sc_posts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,topic_id text NOT NULL REFERENCES public.sc_topics(id),title text NOT NULL CHECK(char_length(title) BETWEEN 3 AND 120),body text NOT NULL CHECK(char_length(body) BETWEEN 3 AND 2000),anonymous boolean NOT NULL DEFAULT true,status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.sc_comments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),post_id uuid NOT NULL REFERENCES public.sc_posts(id) ON DELETE CASCADE,user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,parent_id uuid REFERENCES public.sc_comments(id) ON DELETE CASCADE,body text NOT NULL CHECK(char_length(body) BETWEEN 2 AND 1000),anonymous boolean NOT NULL DEFAULT true,status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.sc_likes(user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,post_id uuid REFERENCES public.sc_posts(id) ON DELETE CASCADE,PRIMARY KEY(user_id,post_id));
CREATE TABLE IF NOT EXISTS public.sc_bookmarks(user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,post_id uuid REFERENCES public.sc_posts(id) ON DELETE CASCADE,PRIMARY KEY(user_id,post_id));
CREATE TABLE IF NOT EXISTS public.sc_interests(user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,topic_id text REFERENCES public.sc_topics(id),PRIMARY KEY(user_id,topic_id));
CREATE TABLE IF NOT EXISTS public.sc_follows(user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,topic_id text REFERENCES public.sc_topics(id),PRIMARY KEY(user_id,topic_id));
CREATE TABLE IF NOT EXISTS public.sc_blocks(user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,blocked_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,PRIMARY KEY(user_id,blocked_id),CHECK(user_id<>blocked_id));
CREATE TABLE IF NOT EXISTS public.sc_reports(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,post_id uuid REFERENCES public.sc_posts(id) ON DELETE CASCADE,comment_id uuid REFERENCES public.sc_comments(id) ON DELETE CASCADE,reason text NOT NULL CHECK(char_length(reason) BETWEEN 3 AND 300),resolved boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now(),CHECK((post_id IS NULL)<>(comment_id IS NULL)));
CREATE TABLE IF NOT EXISTS public.sc_moderators(user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS public.sc_notifications(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,post_id uuid NOT NULL REFERENCES public.sc_posts(id) ON DELETE CASCADE,comment_id uuid UNIQUE REFERENCES public.sc_comments(id) ON DELETE CASCADE,seen boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.sc_feed_signal(id int PRIMARY KEY CHECK(id=1),changed_at timestamptz NOT NULL DEFAULT now()); INSERT INTO public.sc_feed_signal(id) VALUES(1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS public.sc_rate(user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,window_start timestamptz NOT NULL,attempts int NOT NULL);
CREATE INDEX IF NOT EXISTS sc_posts_topic_date ON public.sc_posts(topic_id,created_at DESC);
CREATE INDEX IF NOT EXISTS sc_comments_post_date ON public.sc_comments(post_id,created_at);
CREATE INDEX IF NOT EXISTS sc_reports_pending ON public.sc_reports(resolved,created_at);
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['sc_topics','sc_members','sc_posts','sc_comments','sc_likes','sc_bookmarks','sc_interests','sc_follows','sc_blocks','sc_reports','sc_moderators','sc_notifications','sc_feed_signal','sc_rate'] LOOP EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t); EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC,anon,authenticated',t); EXECUTE format('GRANT ALL ON public.%I TO service_role',t); END LOOP; END $$;
GRANT SELECT ON public.sc_topics TO anon,authenticated;
GRANT SELECT ON public.sc_feed_signal TO authenticated;
DROP POLICY IF EXISTS sc_topic_read ON public.sc_topics; CREATE POLICY sc_topic_read ON public.sc_topics FOR SELECT USING(true);
DROP POLICY IF EXISTS sc_signal_read ON public.sc_feed_signal; CREATE POLICY sc_signal_read ON public.sc_feed_signal FOR SELECT TO authenticated USING(true);
DO $$ BEGIN IF EXISTS(SELECT 1 FROM pg_publication WHERE pubname='supabase_realtime') AND NOT EXISTS(SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='sc_feed_signal') THEN ALTER PUBLICATION supabase_realtime ADD TABLE public.sc_feed_signal; END IF; END $$;
CREATE OR REPLACE FUNCTION public.sc_forum_state(p_topic text DEFAULT NULL,p_mode text DEFAULT 'feed') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); result jsonb; ismod boolean; BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre na conta'; END IF;
 SELECT EXISTS(SELECT 1 FROM public.sc_moderators WHERE user_id=u) INTO ismod;
 SELECT jsonb_build_object('nickname',(SELECT nickname FROM public.sc_members WHERE user_id=u),'moderator',ismod,
 'interests',COALESCE((SELECT jsonb_agg(topic_id) FROM public.sc_interests WHERE user_id=u),'[]'::jsonb),
 'follows',COALESCE((SELECT jsonb_agg(topic_id) FROM public.sc_follows WHERE user_id=u),'[]'::jsonb),
 'notifications',COALESCE((SELECT jsonb_agg(to_jsonb(n)) FROM (SELECT id,post_id,seen,created_at FROM public.sc_notifications WHERE user_id=u ORDER BY created_at DESC LIMIT 30)n),'[]'::jsonb),
 'posts',COALESCE((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.rank DESC,p.created_at DESC) FROM (
 SELECT a.id,a.topic_id,a.title,a.body,a.created_at,a.status,a.user_id=u AS mine,
 CASE WHEN a.anonymous THEN 'Anônimo' ELSE COALESCE(m.nickname,'Viajante') END AS author,
 (SELECT count(*) FROM public.sc_likes l WHERE l.post_id=a.id) AS likes,
 EXISTS(SELECT 1 FROM public.sc_likes l WHERE l.post_id=a.id AND l.user_id=u) AS liked,
 EXISTS(SELECT 1 FROM public.sc_bookmarks b WHERE b.post_id=a.id AND b.user_id=u) AS saved,
 (CASE WHEN EXISTS(SELECT 1 FROM public.sc_interests i WHERE i.user_id=u AND i.topic_id=a.topic_id) THEN 40 ELSE 0 END + CASE WHEN EXISTS(SELECT 1 FROM public.sc_follows f WHERE f.user_id=u AND f.topic_id=a.topic_id) THEN 15 ELSE 0 END + CASE WHEN a.created_at>now()-interval '1 day' THEN 25 ELSE 0 END + least(15,(SELECT count(*) FROM public.sc_likes l WHERE l.post_id=a.id))) AS rank,
 COALESCE((SELECT jsonb_agg(to_jsonb(c) ORDER BY c.created_at) FROM (SELECT b.id,b.parent_id,b.body,b.created_at,b.status,b.user_id=u AS mine,CASE WHEN b.anonymous THEN 'Anônimo' ELSE COALESCE(cm.nickname,'Viajante') END AS author FROM public.sc_comments b LEFT JOIN public.sc_members cm ON cm.user_id=b.user_id WHERE b.post_id=a.id AND (b.status='approved' OR b.user_id=u OR (ismod AND p_mode='moderation')) AND (ismod AND p_mode='moderation' OR NOT EXISTS(SELECT 1 FROM public.sc_blocks x WHERE (x.user_id=u AND x.blocked_id=b.user_id) OR (x.blocked_id=u AND x.user_id=b.user_id))) ORDER BY b.created_at LIMIT 100)c),'[]'::jsonb) AS comments
 FROM public.sc_posts a LEFT JOIN public.sc_members m ON m.user_id=a.user_id
 WHERE (p_topic IS NULL OR a.topic_id=p_topic) AND (a.status='approved' OR a.user_id=u OR (ismod AND p_mode='moderation'))
 AND (ismod AND p_mode='moderation' OR NOT EXISTS(SELECT 1 FROM public.sc_blocks x WHERE (x.user_id=u AND x.blocked_id=a.user_id) OR (x.blocked_id=u AND x.user_id=a.user_id)))
 AND (p_mode<>'saved' OR EXISTS(SELECT 1 FROM public.sc_bookmarks b WHERE b.user_id=u AND b.post_id=a.id))
 AND (p_mode<>'moderation' OR (ismod AND (a.status='pending' OR EXISTS(SELECT 1 FROM public.sc_comments c WHERE c.post_id=a.id AND c.status='pending') OR EXISTS(SELECT 1 FROM public.sc_reports r WHERE NOT r.resolved AND (r.post_id=a.id OR r.comment_id IN(SELECT id FROM public.sc_comments WHERE post_id=a.id))))))
 ORDER BY rank DESC,a.created_at DESC LIMIT 80)p),'[]'::jsonb),
 'reports',CASE WHEN ismod AND p_mode='moderation' THEN COALESCE((SELECT jsonb_agg(to_jsonb(r)) FROM (SELECT id,post_id,comment_id,reason,created_at FROM public.sc_reports WHERE NOT resolved ORDER BY created_at DESC LIMIT 100)r),'[]'::jsonb) ELSE '[]'::jsonb END) INTO result;
 RETURN result; END $$;
CREATE OR REPLACE FUNCTION public.sc_forum_action(p_action text,p_data jsonb DEFAULT '{}'::jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); pid uuid; cid uuid; other uuid; topic text:=p_data->>'topic'; body text:=trim(COALESCE(p_data->>'body','')); title text:=trim(COALESCE(p_data->>'title','')); anonflag boolean:=COALESCE((p_data->>'anonymous')::boolean,true); n int; ismod boolean; decision text; BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Entre na conta'; END IF;
 INSERT INTO public.sc_rate VALUES(u,now(),1) ON CONFLICT(user_id) DO UPDATE SET window_start=CASE WHEN public.sc_rate.window_start<now()-interval '1 minute' THEN now() ELSE public.sc_rate.window_start END,attempts=CASE WHEN public.sc_rate.window_start<now()-interval '1 minute' THEN 1 ELSE public.sc_rate.attempts+1 END RETURNING attempts INTO n;
 IF n>20 THEN RAISE EXCEPTION 'Limite temporário de ações atingido'; END IF;
 IF p_data ? 'post' THEN pid:=(p_data->>'post')::uuid; END IF;
 IF p_data ? 'comment' THEN cid:=(p_data->>'comment')::uuid; END IF;
 SELECT EXISTS(SELECT 1 FROM public.sc_moderators WHERE user_id=u) INTO ismod;
 IF p_action='nickname' THEN IF title ~* '(@|https?://|[0-9]{5,})' THEN RAISE EXCEPTION 'Use apelido sem contato pessoal'; END IF; INSERT INTO public.sc_members VALUES(u,title) ON CONFLICT(user_id) DO UPDATE SET nickname=excluded.nickname;
 ELSIF p_action IN ('interest','follow') THEN
 IF p_action='interest' THEN IF EXISTS(SELECT 1 FROM public.sc_interests WHERE user_id=u AND topic_id=topic) THEN DELETE FROM public.sc_interests WHERE user_id=u AND topic_id=topic; ELSE INSERT INTO public.sc_interests VALUES(u,topic); END IF;
 ELSE IF EXISTS(SELECT 1 FROM public.sc_follows WHERE user_id=u AND topic_id=topic) THEN DELETE FROM public.sc_follows WHERE user_id=u AND topic_id=topic; ELSE INSERT INTO public.sc_follows VALUES(u,topic); END IF; END IF;
 ELSIF p_action IN ('post','comment') THEN
 IF NOT anonflag AND NOT EXISTS(SELECT 1 FROM public.sc_members WHERE user_id=u) THEN RAISE EXCEPTION 'Defina um apelido ou publique anonimamente'; END IF;
 IF (body||' '||title) ~* '(https?://|www\.|[[:alnum:]._%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,}|[0-9]{8,}|\([0-9]{2}\)[ ]?[0-9]{4,5})' THEN RAISE EXCEPTION 'Não publique links, contatos ou dados pessoais'; END IF;
 IF (SELECT count(*) FROM public.sc_posts WHERE user_id=u AND created_at>now()-interval '1 minute')+(SELECT count(*) FROM public.sc_comments WHERE user_id=u AND created_at>now()-interval '1 minute')>=3 THEN RAISE EXCEPTION 'Limite de publicações por minuto'; END IF;
 IF p_action='post' THEN INSERT INTO public.sc_posts(user_id,topic_id,title,body,anonymous) VALUES(u,topic,title,body,anonflag);
 ELSE IF NOT EXISTS(SELECT 1 FROM public.sc_posts a WHERE a.id=pid AND a.status='approved' AND NOT EXISTS(SELECT 1 FROM public.sc_blocks b WHERE (b.user_id=u AND b.blocked_id=a.user_id) OR (b.blocked_id=u AND b.user_id=a.user_id))) THEN RAISE EXCEPTION 'Publicação indisponível'; END IF;
 IF cid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.sc_comments WHERE id=cid AND post_id=pid AND status='approved') THEN RAISE EXCEPTION 'Resposta indisponível'; END IF;
 INSERT INTO public.sc_comments(post_id,user_id,parent_id,body,anonymous) VALUES(pid,u,cid,body,anonflag); END IF;
 ELSIF p_action IN ('like','save','report','block') THEN
 SELECT user_id INTO other FROM public.sc_posts WHERE id=pid AND status='approved'; IF cid IS NOT NULL THEN SELECT user_id INTO other FROM public.sc_comments WHERE id=cid AND post_id=pid AND status='approved'; END IF;
 IF other IS NULL OR EXISTS(SELECT 1 FROM public.sc_blocks x WHERE (x.user_id=u AND x.blocked_id=other) OR (x.blocked_id=u AND x.user_id=other)) THEN RAISE EXCEPTION 'Conteúdo indisponível'; END IF;
 IF p_action='like' THEN IF EXISTS(SELECT 1 FROM public.sc_likes WHERE user_id=u AND post_id=pid) THEN DELETE FROM public.sc_likes WHERE user_id=u AND post_id=pid; ELSE INSERT INTO public.sc_likes VALUES(u,pid); END IF;
 ELSIF p_action='save' THEN IF EXISTS(SELECT 1 FROM public.sc_bookmarks WHERE user_id=u AND post_id=pid) THEN DELETE FROM public.sc_bookmarks WHERE user_id=u AND post_id=pid; ELSE INSERT INTO public.sc_bookmarks VALUES(u,pid); END IF;
 ELSIF p_action='block' THEN INSERT INTO public.sc_blocks VALUES(u,other) ON CONFLICT DO NOTHING;
 ELSE IF EXISTS(SELECT 1 FROM public.sc_reports r WHERE r.user_id=u AND NOT r.resolved AND ((cid IS NULL AND r.post_id=pid) OR r.comment_id=cid)) THEN RAISE EXCEPTION 'Denúncia já registrada'; END IF; INSERT INTO public.sc_reports(user_id,post_id,comment_id,reason) VALUES(u,CASE WHEN cid IS NULL THEN pid END,cid,body); END IF;
 ELSIF p_action='read_notifications' THEN UPDATE public.sc_notifications SET seen=true WHERE user_id=u;
 ELSIF p_action='remove' THEN IF cid IS NULL THEN DELETE FROM public.sc_posts WHERE id=pid AND user_id=u; ELSE DELETE FROM public.sc_comments WHERE id=cid AND user_id=u; END IF;
 ELSIF p_action='moderate' AND ismod THEN decision:=p_data->>'decision'; IF decision NOT IN ('approved','rejected') OR decision IS NULL THEN RAISE EXCEPTION 'Decisão inválida'; END IF;
 IF cid IS NULL THEN UPDATE public.sc_posts SET status=decision WHERE id=pid; ELSE UPDATE public.sc_comments SET status=decision WHERE id=cid AND post_id=pid RETURNING user_id INTO other;
 IF decision='approved' AND other IS NOT NULL THEN INSERT INTO public.sc_notifications(user_id,post_id,comment_id) SELECT a.user_id,pid,cid FROM public.sc_posts a WHERE a.id=pid AND a.user_id<>other ON CONFLICT(comment_id) DO NOTHING; END IF; END IF;
 ELSIF p_action='resolve_report' AND ismod THEN UPDATE public.sc_reports SET resolved=true WHERE id=(p_data->>'report')::uuid;
 ELSE RAISE EXCEPTION 'Ação não autorizada'; END IF;
 UPDATE public.sc_feed_signal SET changed_at=clock_timestamp() WHERE id=1; RETURN jsonb_build_object('ok',true); END $$;
REVOKE ALL ON FUNCTION public.sc_forum_state(text,text),public.sc_forum_action(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.sc_forum_state(text,text),public.sc_forum_action(text,jsonb) TO authenticated;
COMMIT;
