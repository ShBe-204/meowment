
-- ============ Tables ============
CREATE TABLE public.spaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  milestone_date date CHECK (milestone_date IS NULL OR milestone_date BETWEEN DATE '1900-01-01' AND DATE '2200-12-31'),
  request_key text NOT NULL CHECK (request_key ~ '^[a-zA-Z0-9_-]{16,80}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, request_key)
);

CREATE TABLE public.user_settings (
  user_id uuid PRIMARY KEY,
  last_space_id uuid REFERENCES public.spaces(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX user_settings_last_space_idx ON public.user_settings (last_space_id);

CREATE TABLE public.space_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES public.spaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  nickname text NOT NULL CHECK (char_length(nickname) BETWEEN 1 AND 30),
  bio text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 240),
  cat text NOT NULL CHECK (cat IN ('white','orange','black','gray','calico','siamese')),
  heart text NOT NULL CHECK (heart IN ('pink','green','blue','yellow','purple','red')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (space_id, user_id)
);
CREATE INDEX space_members_user_idx ON public.space_members (user_id, space_id);

CREATE TABLE public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES public.spaces(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);
CREATE INDEX invitations_space_idx ON public.invitations (space_id, created_at DESC);

CREATE TABLE public.activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES public.spaces(id) ON DELETE CASCADE,
  author_id uuid REFERENCES public.space_members(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 100),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 3000),
  category text NOT NULL DEFAULT '' CHECK (category IN ('','Food and cafes','Outdoors','Creative activities','Photography','Graduation','Entertainment','Travel','Other')),
  location text NOT NULL DEFAULT '' CHECK (char_length(location) <= 200),
  preferred_month text CHECK (preferred_month IS NULL OR preferred_month ~ '^(19|2[01])[0-9]{2}-(0[1-9]|1[0-2])$'),
  scheduled_date date CHECK (scheduled_date IS NULL OR scheduled_date BETWEEN DATE '1900-01-01' AND DATE '2200-12-31'),
  scheduled_time text CHECK (scheduled_time IS NULL OR scheduled_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 3000),
  status text NOT NULL DEFAULT 'Suggested' CHECK (status IN ('Suggested','Planned','Completed','Cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1,
  request_key text NOT NULL CHECK (request_key ~ '^[a-zA-Z0-9_-]{16,80}$'),
  CHECK (scheduled_time IS NULL OR scheduled_date IS NOT NULL),
  UNIQUE (space_id, author_id, request_key)
);
CREATE INDEX activities_space_created_idx ON public.activities (space_id, created_at DESC);
CREATE INDEX activities_space_date_idx ON public.activities (space_id, scheduled_date);
CREATE INDEX activities_author_idx ON public.activities (author_id);

CREATE TABLE public.activity_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  url text NOT NULL CHECK (char_length(url) <= 2048 AND url ~* '^https?://[^[:space:]/?#@]+([/?#][^[:space:]]*)?$'),
  sort_order integer NOT NULL DEFAULT 0,
  UNIQUE (activity_id, url)
);

-- ============ Grants: read-only for signed-in users, writes only through functions ============
GRANT SELECT ON public.spaces, public.user_settings, public.space_members, public.activities, public.activity_links TO authenticated;
GRANT SELECT (id, space_id, created_at, expires_at, revoked_at) ON public.invitations TO authenticated;
GRANT ALL ON public.spaces, public.user_settings, public.space_members, public.invitations, public.activities, public.activity_links TO service_role;

ALTER TABLE public.spaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.space_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_links ENABLE ROW LEVEL SECURITY;

-- ============ Membership helpers used by policies ============
CREATE FUNCTION public.user_space_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT space_id FROM public.space_members WHERE user_id = auth.uid()
$$;
CREATE FUNCTION public.owned_space_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.spaces WHERE owner_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.user_space_ids(), public.owned_space_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.user_space_ids(), public.owned_space_ids() TO authenticated, service_role;

CREATE POLICY "Members can view their spaces" ON public.spaces
  FOR SELECT TO authenticated USING (id IN (SELECT public.user_space_ids()));
CREATE POLICY "Users can view their own settings" ON public.user_settings
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Members can view members of their spaces" ON public.space_members
  FOR SELECT TO authenticated USING (space_id IN (SELECT public.user_space_ids()));
CREATE POLICY "Owners can view invitations of their spaces" ON public.invitations
  FOR SELECT TO authenticated USING (space_id IN (SELECT public.owned_space_ids()));
CREATE POLICY "Members can view activities of their spaces" ON public.activities
  FOR SELECT TO authenticated USING (space_id IN (SELECT public.user_space_ids()));
CREATE POLICY "Members can view links of their spaces" ON public.activity_links
  FOR SELECT TO authenticated USING (activity_id IN (SELECT a.id FROM public.activities a WHERE a.space_id IN (SELECT public.user_space_ids())));

-- ============ Internal validation helpers ============
CREATE FUNCTION public.meow_uid() RETURNS uuid
LANGUAGE plpgsql STABLE SET search_path = public AS $$
DECLARE v uuid := auth.uid();
BEGIN
  IF v IS NULL THEN RAISE EXCEPTION 'Please sign in to enter your private meadow.'; END IF;
  RETURN v;
END $$;

CREATE FUNCTION public.meow_text(p text, p_label text, p_max int, p_required boolean DEFAULT false) RETURNS text
LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE v text := btrim(coalesce(p, ''));
BEGIN
  IF p_required AND v = '' THEN RAISE EXCEPTION '% is required.', p_label; END IF;
  IF char_length(v) > p_max THEN RAISE EXCEPTION '% must be % characters or fewer.', p_label, p_max; END IF;
  RETURN v;
END $$;

CREATE FUNCTION public.meow_date(p text) RETURNS date
LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE v date;
BEGIN
  IF p IS NULL OR p = '' THEN RETURN NULL; END IF;
  IF p !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN RAISE EXCEPTION 'Choose a valid date between 1900 and 2200.'; END IF;
  BEGIN
    v := p::date;
  EXCEPTION WHEN others THEN
    RAISE EXCEPTION 'That date does not exist.';
  END;
  IF v < DATE '1900-01-01' OR v > DATE '2200-12-31' THEN RAISE EXCEPTION 'Choose a valid date between 1900 and 2200.'; END IF;
  RETURN v;
END $$;

CREATE FUNCTION public.meow_month(p text) RETURNS text
LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
BEGIN
  IF p IS NULL OR p = '' THEN RETURN NULL; END IF;
  IF p !~ '^(19|2[01])[0-9]{2}-(0[1-9]|1[0-2])$' THEN RAISE EXCEPTION 'Choose a valid month.'; END IF;
  RETURN p;
END $$;

CREATE FUNCTION public.meow_time(p text) RETURNS text
LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
BEGIN
  IF p IS NULL OR p = '' THEN RETURN NULL; END IF;
  IF p !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN RAISE EXCEPTION 'Choose a valid time.'; END IF;
  RETURN p;
END $$;

CREATE FUNCTION public.meow_links(p jsonb) RETURNS text[]
LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE v text[] := '{}'; item jsonb; u text;
BEGIN
  IF p IS NULL OR jsonb_typeof(p) = 'null' THEN RETURN v; END IF;
  IF jsonb_typeof(p) <> 'array' OR jsonb_array_length(p) > 5 THEN RAISE EXCEPTION 'Add up to five inspiration links.'; END IF;
  FOR item IN SELECT * FROM jsonb_array_elements(p) LOOP
    IF jsonb_typeof(item) <> 'string' THEN RAISE EXCEPTION 'Inspiration links must be full http or https URLs.'; END IF;
    u := btrim(item #>> '{}');
    IF char_length(u) > 2048 OR u !~* '^https?://[^[:space:]/?#@]+([/?#][^[:space:]]*)?$' THEN
      RAISE EXCEPTION 'Use a safe http or https inspiration URL.';
    END IF;
    IF NOT (u = ANY (v)) THEN v := v || u; END IF;
  END LOOP;
  RETURN v;
END $$;

CREATE FUNCTION public.meow_check_profile(p_cat text, p_heart text) RETURNS void
LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
BEGIN
  IF p_cat IS NULL OR p_cat NOT IN ('white','orange','black','gray','calico','siamese') THEN RAISE EXCEPTION 'Choose a valid cat.'; END IF;
  IF p_heart IS NULL OR p_heart NOT IN ('pink','green','blue','yellow','purple','red') THEN RAISE EXCEPTION 'Choose a valid heart.'; END IF;
END $$;

CREATE FUNCTION public.meow_request_key(p text) RETURNS text
LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
BEGIN
  IF p IS NULL OR p !~ '^[a-zA-Z0-9_-]{16,80}$' THEN RAISE EXCEPTION 'Invalid request key.'; END IF;
  RETURN p;
END $$;

CREATE FUNCTION public.meow_hash(p text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT encode(sha256(convert_to(p, 'UTF8')), 'hex')
$$;

-- Returns the caller's member id in a space, or raises. p_owner_only also requires ownership.
CREATE FUNCTION public.meow_member(p_space_id uuid, p_owner_only boolean DEFAULT false) RETURNS uuid
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := public.meow_uid(); v_member uuid; v_owner uuid;
BEGIN
  SELECT m.id, s.owner_id INTO v_member, v_owner
  FROM public.space_members m JOIN public.spaces s ON s.id = m.space_id
  WHERE m.space_id = p_space_id AND m.user_id = v_uid;
  IF v_member IS NULL THEN RAISE EXCEPTION 'This meadow is unavailable. Check your invitation or choose another space.'; END IF;
  IF p_owner_only AND v_owner <> v_uid THEN RAISE EXCEPTION 'Only the space owner can do that.'; END IF;
  RETURN v_member;
END $$;

-- ============ Session and reads ============
CREATE FUNCTION public.get_session() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := public.meow_uid();
BEGIN
  INSERT INTO public.user_settings (user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;
  RETURN jsonb_build_object(
    'spaces', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'nickname', m.nickname, 'cat', m.cat,
        'member_count', (SELECT count(*) FROM public.space_members n WHERE n.space_id = s.id)
      ) ORDER BY s.created_at DESC)
      FROM public.spaces s JOIN public.space_members m ON m.space_id = s.id
      WHERE m.user_id = v_uid), '[]'::jsonb),
    'last_space_id', (SELECT last_space_id FROM public.user_settings WHERE user_id = v_uid)
  );
END $$;

CREATE FUNCTION public.get_space(p_space_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := public.meow_uid(); v_member uuid := public.meow_member(p_space_id); v_seen timestamptz;
BEGIN
  SELECT last_seen_at INTO v_seen FROM public.space_members WHERE id = v_member;
  RETURN (
    SELECT jsonb_build_object(
      'space', jsonb_build_object('id', s.id, 'name', s.name, 'description', s.description,
        'milestone_date', s.milestone_date, 'created_at', s.created_at, 'is_owner', s.owner_id = v_uid),
      'members', coalesce((
        SELECT jsonb_agg(jsonb_build_object(
          'id', m.id, 'nickname', m.nickname, 'bio', m.bio, 'cat', m.cat, 'heart', m.heart, 'joined_at', m.joined_at,
          'is_self', m.user_id = v_uid, 'is_owner', m.user_id = s.owner_id,
          'contributions', (SELECT count(*) FROM public.activities a WHERE a.author_id = m.id),
          'unread', (SELECT count(*) FROM public.activities a WHERE a.author_id = m.id AND m.user_id <> v_uid AND a.created_at > v_seen)
        ) ORDER BY m.joined_at, m.id)
        FROM public.space_members m WHERE m.space_id = s.id), '[]'::jsonb),
      'activities', coalesce((
        SELECT jsonb_agg(jsonb_build_object(
          'id', a.id, 'space_id', a.space_id, 'author_id', a.author_id, 'title', a.title, 'description', a.description,
          'category', a.category, 'location', a.location, 'preferred_month', a.preferred_month,
          'scheduled_date', a.scheduled_date, 'scheduled_time', a.scheduled_time, 'notes', a.notes, 'status', a.status,
          'created_at', a.created_at, 'updated_at', a.updated_at, 'version', a.version,
          'links', coalesce((SELECT jsonb_agg(l.url ORDER BY l.sort_order) FROM public.activity_links l WHERE l.activity_id = a.id), '[]'::jsonb)
        ) ORDER BY a.created_at DESC, a.id)
        FROM public.activities a WHERE a.space_id = s.id), '[]'::jsonb)
    )
    FROM public.spaces s WHERE s.id = p_space_id
  );
END $$;

CREATE FUNCTION public.mark_space_seen(p_space_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_member uuid := public.meow_member(p_space_id);
BEGIN
  UPDATE public.space_members SET last_seen_at = now() WHERE id = v_member;
END $$;

-- ============ Spaces ============
CREATE FUNCTION public.create_space(p_name text, p_description text, p_milestone_date text,
  p_nickname text, p_bio text, p_cat text, p_heart text, p_request_key text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := public.meow_uid(); v_id uuid;
  v_name text := public.meow_text(p_name, 'Space name', 60, true);
  v_desc text := public.meow_text(p_description, 'Description', 500);
  v_date date := public.meow_date(p_milestone_date);
  v_nick text := public.meow_text(p_nickname, 'Nickname', 30, true);
  v_bio text := public.meow_text(p_bio, 'Bio', 240);
  v_key text := public.meow_request_key(p_request_key);
BEGIN
  PERFORM public.meow_check_profile(p_cat, p_heart);
  SELECT id INTO v_id FROM public.spaces WHERE owner_id = v_uid AND request_key = v_key;
  IF v_id IS NOT NULL THEN RETURN v_id; END IF;
  INSERT INTO public.spaces (owner_id, name, description, milestone_date, request_key)
    VALUES (v_uid, v_name, v_desc, v_date, v_key) RETURNING id INTO v_id;
  INSERT INTO public.space_members (space_id, user_id, nickname, bio, cat, heart)
    VALUES (v_id, v_uid, v_nick, v_bio, p_cat, p_heart);
  INSERT INTO public.user_settings (user_id, last_space_id) VALUES (v_uid, v_id)
    ON CONFLICT (user_id) DO UPDATE SET last_space_id = EXCLUDED.last_space_id;
  RETURN v_id;
END $$;

CREATE FUNCTION public.select_space(p_space_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := public.meow_uid();
BEGIN
  PERFORM public.meow_member(p_space_id);
  INSERT INTO public.user_settings (user_id, last_space_id) VALUES (v_uid, p_space_id)
    ON CONFLICT (user_id) DO UPDATE SET last_space_id = EXCLUDED.last_space_id;
END $$;

CREATE FUNCTION public.update_space(p_space_id uuid, p_name text, p_description text, p_milestone_date text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.meow_member(p_space_id, true);
  UPDATE public.spaces SET name = public.meow_text(p_name, 'Space name', 60, true),
    description = public.meow_text(p_description, 'Description', 500),
    milestone_date = public.meow_date(p_milestone_date)
  WHERE id = p_space_id;
END $$;

CREATE FUNCTION public.delete_space(p_space_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.meow_member(p_space_id, true);
  DELETE FROM public.spaces WHERE id = p_space_id;
END $$;

-- ============ Invitations ============
CREATE FUNCTION public.create_invitation(p_space_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := public.meow_uid(); v_id uuid; v_expires timestamptz := now() + interval '7 days';
  v_token text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
BEGIN
  PERFORM public.meow_member(p_space_id, true);
  INSERT INTO public.invitations (space_id, token_hash, created_by, expires_at)
    VALUES (p_space_id, public.meow_hash(v_token), v_uid, v_expires) RETURNING id INTO v_id;
  RETURN jsonb_build_object('id', v_id, 'token', v_token, 'expires_at', v_expires);
END $$;

CREATE FUNCTION public.revoke_invitation(p_invitation_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_space uuid;
BEGIN
  PERFORM public.meow_uid();
  SELECT space_id INTO v_space FROM public.invitations WHERE id = p_invitation_id;
  IF v_space IS NULL THEN RAISE EXCEPTION 'That invitation is no longer here.'; END IF;
  PERFORM public.meow_member(v_space, true);
  UPDATE public.invitations SET revoked_at = now() WHERE id = p_invitation_id AND revoked_at IS NULL;
END $$;

CREATE FUNCTION public.meow_valid_invitation(p_token text) RETURNS uuid
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid;
BEGIN
  IF p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'This invitation is invalid or has expired. Ask your friend for a fresh link.';
  END IF;
  SELECT id INTO v_id FROM public.invitations
    WHERE token_hash = public.meow_hash(p_token) AND revoked_at IS NULL AND expires_at > now();
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'This invitation is invalid, revoked, or expired. Ask your friend for a fresh link.';
  END IF;
  RETURN v_id;
END $$;

CREATE FUNCTION public.inspect_invitation(p_token text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := public.meow_uid(); v_inv uuid := public.meow_valid_invitation(p_token);
BEGIN
  RETURN (
    SELECT jsonb_build_object('name', s.name, 'description', s.description,
      'member_space_id', (SELECT m.space_id FROM public.space_members m WHERE m.space_id = s.id AND m.user_id = v_uid))
    FROM public.invitations i JOIN public.spaces s ON s.id = i.space_id WHERE i.id = v_inv
  );
END $$;

CREATE FUNCTION public.join_space(p_token text, p_nickname text, p_bio text, p_cat text, p_heart text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := public.meow_uid(); v_inv uuid := public.meow_valid_invitation(p_token); v_space uuid; v_new uuid;
  v_nick text := public.meow_text(p_nickname, 'Nickname', 30, true);
  v_bio text := public.meow_text(p_bio, 'Bio', 240);
BEGIN
  PERFORM public.meow_check_profile(p_cat, p_heart);
  -- Lock the invitation so a revoke cannot race the join.
  SELECT space_id INTO v_space FROM public.invitations
    WHERE id = v_inv AND revoked_at IS NULL AND expires_at > now() FOR SHARE;
  IF v_space IS NULL THEN RAISE EXCEPTION 'This invitation was revoked or expired before you joined.'; END IF;
  INSERT INTO public.space_members (space_id, user_id, nickname, bio, cat, heart)
    VALUES (v_space, v_uid, v_nick, v_bio, p_cat, p_heart)
    ON CONFLICT (space_id, user_id) DO NOTHING RETURNING id INTO v_new;
  INSERT INTO public.user_settings (user_id, last_space_id) VALUES (v_uid, v_space)
    ON CONFLICT (user_id) DO UPDATE SET last_space_id = EXCLUDED.last_space_id;
  RETURN jsonb_build_object('space_id', v_space, 'joined', v_new IS NOT NULL);
END $$;

-- ============ Members ============
CREATE FUNCTION public.update_profile(p_space_id uuid, p_nickname text, p_bio text, p_cat text, p_heart text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_member uuid := public.meow_member(p_space_id);
BEGIN
  PERFORM public.meow_check_profile(p_cat, p_heart);
  UPDATE public.space_members SET nickname = public.meow_text(p_nickname, 'Nickname', 30, true),
    bio = public.meow_text(p_bio, 'Bio', 240), cat = p_cat, heart = p_heart
  WHERE id = v_member;
END $$;

CREATE FUNCTION public.remove_member(p_member_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := public.meow_uid(); v_space uuid; v_target_user uuid; v_owner uuid;
BEGIN
  SELECT m.space_id, m.user_id, s.owner_id INTO v_space, v_target_user, v_owner
  FROM public.space_members m JOIN public.spaces s ON s.id = m.space_id WHERE m.id = p_member_id;
  IF v_space IS NULL THEN RAISE EXCEPTION 'That friend is no longer in this space.'; END IF;
  PERFORM public.meow_member(v_space);
  IF v_target_user <> v_uid AND v_owner <> v_uid THEN RAISE EXCEPTION 'Only the owner can remove another member.'; END IF;
  IF v_target_user = v_owner THEN RAISE EXCEPTION 'The owner must delete the space before leaving.'; END IF;
  UPDATE public.user_settings SET last_space_id = NULL WHERE user_id = v_target_user AND last_space_id = v_space;
  DELETE FROM public.space_members WHERE id = p_member_id;
END $$;

CREATE FUNCTION public.delete_my_data() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := public.meow_uid();
BEGIN
  DELETE FROM public.spaces WHERE owner_id = v_uid;
  DELETE FROM public.space_members WHERE user_id = v_uid;
  DELETE FROM public.user_settings WHERE user_id = v_uid;
END $$;

-- ============ Activities ============
CREATE FUNCTION public.create_activity(p_space_id uuid, p_activity jsonb, p_request_key text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_member uuid := public.meow_member(p_space_id); v_key text := public.meow_request_key(p_request_key);
  v_id uuid; v_links text[]; v_date date; v_time text; k text; i int;
BEGIN
  IF p_activity IS NULL OR jsonb_typeof(p_activity) <> 'object' THEN RAISE EXCEPTION 'Please send a valid form.'; END IF;
  FOR k IN SELECT jsonb_object_keys(p_activity) LOOP
    IF NOT (k = ANY (ARRAY['title','description','category','location','preferred_month','scheduled_date','scheduled_time','notes','links'])) THEN
      RAISE EXCEPTION 'This form contains unsupported fields.';
    END IF;
  END LOOP;
  SELECT id INTO v_id FROM public.activities WHERE space_id = p_space_id AND author_id = v_member AND request_key = v_key;
  IF v_id IS NOT NULL THEN RETURN v_id; END IF;
  v_date := public.meow_date(p_activity->>'scheduled_date');
  v_time := public.meow_time(p_activity->>'scheduled_time');
  IF v_time IS NOT NULL AND v_date IS NULL THEN RAISE EXCEPTION 'Add a date before choosing a time.'; END IF;
  IF coalesce(p_activity->>'category', '') NOT IN ('','Food and cafes','Outdoors','Creative activities','Photography','Graduation','Entertainment','Travel','Other') THEN
    RAISE EXCEPTION 'Choose a valid category.';
  END IF;
  v_links := public.meow_links(p_activity->'links');
  INSERT INTO public.activities (space_id, author_id, title, description, category, location, preferred_month, scheduled_date, scheduled_time, notes, request_key)
  VALUES (p_space_id, v_member,
    public.meow_text(p_activity->>'title', 'Title', 100, true),
    public.meow_text(p_activity->>'description', 'Description', 3000),
    coalesce(p_activity->>'category', ''),
    public.meow_text(p_activity->>'location', 'Location', 200),
    public.meow_month(p_activity->>'preferred_month'), v_date, v_time,
    public.meow_text(p_activity->>'notes', 'Notes', 3000), v_key)
  RETURNING id INTO v_id;
  FOR i IN 1 .. coalesce(array_length(v_links, 1), 0) LOOP
    INSERT INTO public.activity_links (activity_id, url, sort_order) VALUES (v_id, v_links[i], i - 1);
  END LOOP;
  RETURN v_id;
END $$;

CREATE FUNCTION public.update_activity(p_activity_id uuid, p_version integer, p_changes jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := public.meow_uid(); a public.activities%ROWTYPE; v_member uuid; v_owner uuid; v_can_edit boolean;
  v_links text[]; v_date date; v_time text; v_status text; v_category text; k text; i int;
  c_content text[] := ARRAY['title','description','category','location','notes','links'];
  c_planning text[] := ARRAY['status','scheduled_date','scheduled_time','preferred_month'];
BEGIN
  SELECT * INTO a FROM public.activities WHERE id = p_activity_id FOR UPDATE;
  IF a.id IS NULL THEN RAISE EXCEPTION 'That activity is no longer here.'; END IF;
  v_member := public.meow_member(a.space_id);
  SELECT owner_id INTO v_owner FROM public.spaces WHERE id = a.space_id;
  v_can_edit := coalesce(a.author_id = v_member, false) OR v_owner = v_uid;
  IF p_changes IS NULL OR jsonb_typeof(p_changes) <> 'object' THEN RAISE EXCEPTION 'Please send a valid form.'; END IF;
  FOR k IN SELECT jsonb_object_keys(p_changes) LOOP
    IF NOT (k = ANY (c_content || c_planning)) THEN RAISE EXCEPTION 'This form contains unsupported fields.'; END IF;
    IF NOT v_can_edit AND k = ANY (c_content) THEN
      RAISE EXCEPTION 'Only the author or owner can edit the original post. You can still update the plan.';
    END IF;
  END LOOP;
  IF p_version IS NULL OR a.version <> p_version THEN
    RAISE EXCEPTION 'A friend updated this activity. Reopen it to see the latest version.';
  END IF;
  v_date := CASE WHEN p_changes ? 'scheduled_date' THEN public.meow_date(p_changes->>'scheduled_date') ELSE a.scheduled_date END;
  v_time := CASE WHEN p_changes ? 'scheduled_time' THEN public.meow_time(p_changes->>'scheduled_time') ELSE a.scheduled_time END;
  IF v_time IS NOT NULL AND v_date IS NULL THEN RAISE EXCEPTION 'Add a date before choosing a time.'; END IF;
  v_status := CASE WHEN p_changes ? 'status' THEN p_changes->>'status' ELSE a.status END;
  IF v_status IS NULL OR v_status NOT IN ('Suggested','Planned','Completed','Cancelled') THEN RAISE EXCEPTION 'Choose a valid status.'; END IF;
  v_category := CASE WHEN p_changes ? 'category' THEN coalesce(p_changes->>'category', '') ELSE a.category END;
  IF v_category NOT IN ('','Food and cafes','Outdoors','Creative activities','Photography','Graduation','Entertainment','Travel','Other') THEN
    RAISE EXCEPTION 'Choose a valid category.';
  END IF;
  UPDATE public.activities SET
    title = CASE WHEN p_changes ? 'title' THEN public.meow_text(p_changes->>'title', 'Title', 100, true) ELSE title END,
    description = CASE WHEN p_changes ? 'description' THEN public.meow_text(p_changes->>'description', 'Description', 3000) ELSE description END,
    category = v_category,
    location = CASE WHEN p_changes ? 'location' THEN public.meow_text(p_changes->>'location', 'Location', 200) ELSE location END,
    notes = CASE WHEN p_changes ? 'notes' THEN public.meow_text(p_changes->>'notes', 'Notes', 3000) ELSE notes END,
    preferred_month = CASE WHEN p_changes ? 'preferred_month' THEN public.meow_month(p_changes->>'preferred_month') ELSE preferred_month END,
    scheduled_date = v_date, scheduled_time = v_time, status = v_status,
    updated_at = now(), version = version + 1
  WHERE id = a.id;
  IF p_changes ? 'links' THEN
    v_links := public.meow_links(p_changes->'links');
    DELETE FROM public.activity_links WHERE activity_id = a.id;
    FOR i IN 1 .. coalesce(array_length(v_links, 1), 0) LOOP
      INSERT INTO public.activity_links (activity_id, url, sort_order) VALUES (a.id, v_links[i], i - 1);
    END LOOP;
  END IF;
END $$;

CREATE FUNCTION public.delete_activity(p_activity_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := public.meow_uid(); v_space uuid; v_author uuid; v_member uuid; v_owner uuid;
BEGIN
  SELECT space_id, author_id INTO v_space, v_author FROM public.activities WHERE id = p_activity_id;
  IF v_space IS NULL THEN RAISE EXCEPTION 'That activity is no longer here.'; END IF;
  v_member := public.meow_member(v_space);
  SELECT owner_id INTO v_owner FROM public.spaces WHERE id = v_space;
  IF NOT (coalesce(v_author = v_member, false) OR v_owner = v_uid) THEN
    RAISE EXCEPTION 'Only the author or space owner can delete this activity.';
  END IF;
  DELETE FROM public.activities WHERE id = p_activity_id;
END $$;

-- ============ Function privileges: nothing for signed-out callers ============
REVOKE EXECUTE ON FUNCTION
  public.meow_uid(), public.meow_text(text, text, int, boolean), public.meow_date(text), public.meow_month(text),
  public.meow_time(text), public.meow_links(jsonb), public.meow_check_profile(text, text), public.meow_request_key(text),
  public.meow_hash(text), public.meow_member(uuid, boolean), public.meow_valid_invitation(text),
  public.get_session(), public.get_space(uuid), public.mark_space_seen(uuid),
  public.create_space(text, text, text, text, text, text, text, text), public.select_space(uuid),
  public.update_space(uuid, text, text, text), public.delete_space(uuid),
  public.create_invitation(uuid), public.revoke_invitation(uuid), public.inspect_invitation(text),
  public.join_space(text, text, text, text, text), public.update_profile(uuid, text, text, text, text),
  public.remove_member(uuid), public.delete_my_data(),
  public.create_activity(uuid, jsonb, text), public.update_activity(uuid, integer, jsonb), public.delete_activity(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.get_session(), public.get_space(uuid), public.mark_space_seen(uuid),
  public.create_space(text, text, text, text, text, text, text, text), public.select_space(uuid),
  public.update_space(uuid, text, text, text), public.delete_space(uuid),
  public.create_invitation(uuid), public.revoke_invitation(uuid), public.inspect_invitation(text),
  public.join_space(text, text, text, text, text), public.update_profile(uuid, text, text, text, text),
  public.remove_member(uuid), public.delete_my_data(),
  public.create_activity(uuid, jsonb, text), public.update_activity(uuid, integer, jsonb), public.delete_activity(uuid)
TO authenticated, service_role;
