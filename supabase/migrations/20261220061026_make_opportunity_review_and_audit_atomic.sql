-- Make verification decisions and their audit records one atomic transaction.
CREATE OR REPLACE FUNCTION public.approve_opportunity(
  p_opportunity_id uuid,
  p_evidence_url text,
  p_notes text,
  p_source_checked boolean,
  p_deadline_checked boolean,
  p_eligibility_checked boolean,
  p_requirements_checked boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_updated_id uuid;
BEGIN
  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_user_id AND role = 'admin'
  ) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Administrator access is required.';
  END IF;
  IF p_source_checked IS DISTINCT FROM TRUE
     OR p_deadline_checked IS DISTINCT FROM TRUE
     OR p_eligibility_checked IS DISTINCT FROM TRUE
     OR p_requirements_checked IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'All four verification checks are required.';
  END IF;
  IF p_evidence_url IS NULL OR length(p_evidence_url) > 2048
     OR p_evidence_url !~ '^https://[^[:space:]]+$' THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'A valid HTTPS evidence URL is required.';
  END IF;
  IF length(coalesce(p_notes, '')) > 5000 THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Review notes are too long.';
  END IF;
  UPDATE public.opportunities
  SET verification_status = 'verified', status = 'published',
      publication_status = 'published', published_at = now(), last_verified_at = now()
  WHERE id = p_opportunity_id AND verification_status = 'pending'
  RETURNING id INTO v_updated_id;
  IF v_updated_id IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'This opportunity is no longer pending review.';
  END IF;
  INSERT INTO public.verification_logs (
    opportunity_id, reviewer_id, verification_status, evidence_url, notes,
    source_checked, deadline_checked, eligibility_checked, requirements_checked
  ) VALUES (
    v_updated_id, v_user_id, 'verified', p_evidence_url, nullif(btrim(p_notes), ''),
    p_source_checked, p_deadline_checked, p_eligibility_checked, p_requirements_checked
  );
  RETURN v_updated_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.approve_opportunity(uuid, text, text, boolean, boolean, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_opportunity(uuid, text, text, boolean, boolean, boolean, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.reject_opportunity(
  p_opportunity_id uuid, p_evidence_url text, p_notes text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_updated_id uuid;
BEGIN
  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_user_id AND role = 'admin'
  ) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Administrator access is required.';
  END IF;
  IF p_evidence_url IS NOT NULL AND (
    length(p_evidence_url) > 2048 OR p_evidence_url !~ '^https://[^[:space:]]+$'
  ) THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Evidence URL must use HTTPS.';
  END IF;
  IF length(coalesce(p_notes, '')) > 5000 THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Review notes are too long.';
  END IF;
  UPDATE public.opportunities
  SET verification_status = 'rejected', status = 'archived', publication_status = 'draft'
  WHERE id = p_opportunity_id AND verification_status = 'pending'
  RETURNING id INTO v_updated_id;
  IF v_updated_id IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'This opportunity is no longer pending review.';
  END IF;
  INSERT INTO public.verification_logs (
    opportunity_id, reviewer_id, verification_status, evidence_url, notes,
    source_checked, deadline_checked, eligibility_checked, requirements_checked
  ) VALUES (
    v_updated_id, v_user_id, 'rejected', nullif(btrim(p_evidence_url), ''),
    coalesce(nullif(btrim(p_notes), ''), 'Rejected during administrative review.'),
    false, false, false, false
  );
  RETURN v_updated_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.reject_opportunity(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_opportunity(uuid, text, text) TO authenticated;
