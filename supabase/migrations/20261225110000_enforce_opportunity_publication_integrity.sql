-- Enforce publication completeness and freshness inside the database RPC.
-- UI checks are helpful, but the database must remain the final publication gate.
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
  v_opportunity public.opportunities%ROWTYPE;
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

  SELECT * INTO v_opportunity
  FROM public.opportunities
  WHERE id = p_opportunity_id AND verification_status = 'pending'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'This opportunity is no longer pending review.';
  END IF;

  IF nullif(btrim(v_opportunity.title), '') IS NULL
     OR nullif(btrim(v_opportunity.organization), '') IS NULL
     OR nullif(btrim(v_opportunity.description), '') IS NULL
     OR nullif(btrim(v_opportunity.eligibility), '') IS NULL
     OR nullif(btrim(v_opportunity.application_requirements), '') IS NULL
     OR nullif(btrim(v_opportunity.application_url), '') IS NULL
     OR v_opportunity.application_url !~ '^https://[^[:space:]]+$'
     OR nullif(btrim(v_opportunity.source_url), '') IS NULL
     OR v_opportunity.source_url !~ '^https://[^[:space:]]+$' THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'The listing is incomplete. Title, organisation, description, eligibility, requirements, and valid official HTTPS source and application URLs are required.';
  END IF;

  IF v_opportunity.application_deadline IS NOT NULL
     AND v_opportunity.application_deadline < now() THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'The application deadline has passed. Recheck the official source and update the deadline before publishing.';
  END IF;

  UPDATE public.opportunities
  SET verification_status = 'verified', status = 'published',
      publication_status = 'published', published_at = now(), last_verified_at = now()
  WHERE id = p_opportunity_id AND verification_status = 'pending';

  INSERT INTO public.verification_logs (
    opportunity_id, reviewer_id, verification_status, evidence_url, notes,
    source_checked, deadline_checked, eligibility_checked, requirements_checked
  ) VALUES (
    p_opportunity_id, v_user_id, 'verified', p_evidence_url, nullif(btrim(p_notes), ''),
    p_source_checked, p_deadline_checked, p_eligibility_checked, p_requirements_checked
  );

  RETURN p_opportunity_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.approve_opportunity(uuid, text, text, boolean, boolean, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_opportunity(uuid, text, text, boolean, boolean, boolean, boolean) TO authenticated;
