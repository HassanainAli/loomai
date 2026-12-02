ALTER TABLE public.match_settings ADD COLUMN IF NOT EXISTS min_match_score real NOT NULL DEFAULT 0.35;
COMMENT ON COLUMN public.match_settings.min_match_score IS 'Pairs whose semantic chemistry is below this cutoff are never introduced.';

CREATE OR REPLACE FUNCTION public.generate_nightly_matches(p_drop date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  s public.match_settings%ROWTYPE;
  c record;
  created integer := 0;
BEGIN
  SELECT * INTO s FROM public.match_settings WHERE id = 1;
  DROP TABLE IF EXISTS pg_temp._counts;
  CREATE TEMP TABLE _counts (user_id uuid PRIMARY KEY, n int NOT NULL) ON COMMIT DROP;
  INSERT INTO _counts SELECT user_id, count(*) FROM public.matches WHERE drop_date = p_drop GROUP BY user_id;
  FOR c IN
    WITH unlocked AS (
      SELECT p.campus_hub FROM public.profiles p
      WHERE p.campus_hub IS NOT NULL AND p.gender IS NOT NULL AND p.target_preference IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.id AND ur.role = 'admin')
      GROUP BY p.campus_hub HAVING count(*) >= s.min_campus_participants
    ), today AS (
      SELECT DISTINCT ON (pr.user_id) pr.user_id, pr.answer_embedding AS emb
      FROM public.prompt_responses pr
      WHERE pr.drop_date = p_drop AND pr.answer_embedding IS NOT NULL
      ORDER BY pr.user_id, pr.created_at DESC
    ), fb AS (
      SELECT h.user_id,
        count(*) FILTER (WHERE h.separation_category = 'Core values didn''t align') AS values_n,
        count(*) FILTER (WHERE h.separation_category = 'Energy/pacing was off') AS energy_n
      FROM public.match_history h
      WHERE h.created_at > now() - make_interval(days => s.feedback_decay_days)
      GROUP BY h.user_id
    ), eligible AS (
      SELECT t.user_id, t.emb, p.gender, p.target_preference, p.baseline_embedding,
             coalesce(mp.balance, 'mirror') AS balance, mp.intention,
             (coalesce(fb.values_n, 0) > 0) AS values_focus,
             (coalesce(fb.energy_n, 0) > 0) AS energy_focus
      FROM today t
      JOIN public.profiles p ON p.id = t.user_id
      JOIN unlocked u ON u.campus_hub = p.campus_hub
      LEFT JOIN fb ON fb.user_id = t.user_id
      LEFT JOIN LATERAL (
        SELECT m.balance, m.intention, m.pause_matching FROM public.matching_preferences m
        WHERE m.user_id = t.user_id ORDER BY m.updated_at DESC LIMIT 1
      ) mp ON true
      WHERE coalesce(mp.pause_matching, false) = false
        AND NOT EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = t.user_id AND ur.role = 'admin')
        AND NOT EXISTS (SELECT 1 FROM public.match_threads th WHERE th.status = 'active' AND (th.user_a = t.user_id OR th.user_b = t.user_id))
    ), pairs AS (
      SELECT a.user_id AS ua, b.user_id AS ub, a.balance AS ba, b.balance AS bb,
             (a.values_focus OR b.values_focus) AS vfocus, (a.energy_focus OR b.energy_focus) AS efocus,
             (a.intention IS NOT NULL AND a.intention = b.intention) AS same_intent,
             (1 - (a.emb <=> b.emb))::real AS daily_sim,
             CASE WHEN a.baseline_embedding IS NOT NULL AND b.baseline_embedding IS NOT NULL
                  THEN (1 - (a.baseline_embedding <=> b.baseline_embedding))::real END AS base_sim,
             (SELECT max(1 - (b.baseline_embedding <=> ep.baseline_embedding)) FROM public.match_history h
               JOIN public.profiles ep ON ep.id = h.matched_user_id
               WHERE h.user_id = a.user_id AND h.source = 'end_connection'
                 AND h.created_at > now() - make_interval(days => s.feedback_decay_days)
                 AND b.baseline_embedding IS NOT NULL AND ep.baseline_embedding IS NOT NULL)::real AS a_ex_sim,
             (SELECT max(1 - (a.baseline_embedding <=> ep.baseline_embedding)) FROM public.match_history h
               JOIN public.profiles ep ON ep.id = h.matched_user_id
               WHERE h.user_id = b.user_id AND h.source = 'end_connection'
                 AND h.created_at > now() - make_interval(days => s.feedback_decay_days)
                 AND a.baseline_embedding IS NOT NULL AND ep.baseline_embedding IS NOT NULL)::real AS b_ex_sim
      FROM eligible a JOIN eligible b ON a.user_id < b.user_id
      WHERE public.gender_fits(a.target_preference, b.gender)
        AND public.gender_fits(b.target_preference, a.gender)
        AND NOT EXISTS (SELECT 1 FROM public.user_blocks x
                        WHERE (x.blocker_id = a.user_id AND x.blocked_id = b.user_id)
                           OR (x.blocker_id = b.user_id AND x.blocked_id = a.user_id))
        AND NOT EXISTS (SELECT 1 FROM public.matches m
                        WHERE m.user_id = a.user_id AND m.matched_user_id = b.user_id
                          AND m.drop_date > p_drop - s.repeat_cooldown_days AND m.drop_date <= p_drop)
    ), scored AS (
      SELECT *,
        CASE WHEN base_sim IS NOT NULL AND s.baseline_weight > 0
             THEN (s.daily_weight * daily_sim + s.baseline_weight * base_sim) / (s.daily_weight + s.baseline_weight)
             ELSE daily_sim END::real AS blended
      FROM pairs
    ), sided AS (
      SELECT *,
        CASE WHEN vfocus THEN daily_sim ELSE blended END::real AS chemistry,
        ((public.balance_fit(ba, blended, s.counterweight_target)
          + public.balance_fit(bb, blended, s.counterweight_target)) / 2)::real AS pacing,
        (s.feedback_penalty_weight * (greatest(coalesce(a_ex_sim, 0), 0) + greatest(coalesce(b_ex_sim, 0), 0)) / 2)::real AS penalty
      FROM scored
    )
    SELECT ua, ub, daily_sim, base_sim, pacing AS style_fit, penalty,
      (chemistry
        + public.energy_bonus(ba, bb, pacing, s.energy_weight, efocus, s.feedback_focus_boost)
        + CASE WHEN same_intent THEN s.intent_bonus ELSE 0 END
        - penalty)::real AS score
    FROM sided
    WHERE chemistry >= s.min_match_score
    ORDER BY score DESC, ua, ub
  LOOP
    IF coalesce((SELECT n FROM _counts WHERE user_id = c.ua), 0) >= s.max_matches_per_user
       OR coalesce((SELECT n FROM _counts WHERE user_id = c.ub), 0) >= s.max_matches_per_user THEN
      CONTINUE;
    END IF;
    INSERT INTO public.matches (drop_date, user_id, matched_user_id, similarity_score, score, base_sim, style_fit, feedback_penalty)
    VALUES (p_drop, c.ua, c.ub, c.daily_sim, c.score, c.base_sim, c.style_fit, c.penalty),
           (p_drop, c.ub, c.ua, c.daily_sim, c.score, c.base_sim, c.style_fit, c.penalty)
    ON CONFLICT DO NOTHING;
    INSERT INTO _counts VALUES (c.ua, 1), (c.ub, 1)
      ON CONFLICT (user_id) DO UPDATE SET n = _counts.n + 1;
    created := created + 1;
  END LOOP;
  PERFORM public.expire_old_matches(p_drop);
  RETURN created;
END $function$;
DROP FUNCTION IF EXISTS public.get_drop_state();
CREATE FUNCTION public.get_drop_state()
 RETURNS TABLE(answered_today boolean, had_match_last_drop boolean, in_active_chat boolean, entered_last_drop boolean)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT
    EXISTS (SELECT 1 FROM public.prompt_responses WHERE user_id = auth.uid() AND drop_date = public.current_drop_date()),
    EXISTS (SELECT 1 FROM public.matches WHERE user_id = auth.uid() AND drop_date = public.current_drop_date() - 1),
    EXISTS (SELECT 1 FROM public.match_threads WHERE status = 'active' AND auth.uid() IN (user_a, user_b)),
    EXISTS (SELECT 1 FROM public.prompt_responses WHERE user_id = auth.uid() AND drop_date = public.current_drop_date() - 1 AND answer_embedding IS NOT NULL)
$$;
REVOKE ALL ON FUNCTION public.get_drop_state() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_drop_state() TO authenticated, service_role;
