-- Align provider approval with the existing opportunity verification contract.
-- Eligibility and application requirements are mandatory, and the details check
-- is recorded as both checks required by approve_opportunity. The separate
-- application-route check remains mandatory in this provider RPC.
-- Make scam and payment-risk screening an explicit mandatory approval gate.
drop function if exists public.admin_review_provider_submission(uuid, text, text, boolean, boolean, boolean, boolean);

create or replace function public.admin_review_provider_submission(
  p_submission_id uuid,
  p_decision text,
  p_notes text default null,
  p_source_checked boolean default false,
  p_details_checked boolean default false,
  p_application_checked boolean default false,
  p_deadline_checked boolean default false,
  p_scam_checked boolean default false
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_submission public.opportunity_submissions%rowtype;
  v_provider public.provider_profiles%rowtype;
  v_opportunity_id uuid;
  v_slug text;
begin
  if not public.is_oportia_admin() then
    raise exception 'Administrator access required';
  end if;
  if p_decision not in ('approved','needs_changes','rejected') then
    raise exception 'Invalid review decision';
  end if;
  if length(btrim(coalesce(p_notes,''))) < 12 then
    raise exception 'Record at least 12 characters of review evidence or decision rationale';
  end if;

  select * into v_submission
  from public.opportunity_submissions
  where id = p_submission_id
  for update;
  if not found then
    raise exception 'Submission not found';
  end if;
  if v_submission.status not in ('submitted','under_review') then
    raise exception 'Only newly submitted or actively reviewed opportunities can receive a final decision';
  end if;

  select * into v_provider
  from public.provider_profiles
  where id = v_submission.provider_id;
  if not found then
    raise exception 'Provider profile not found';
  end if;

  if p_decision = 'approved' then
    if v_provider.verification_status <> 'verified' then
      raise exception 'Verify the provider identity before approving an opportunity';
    end if;
    if not (p_source_checked and p_details_checked and p_application_checked and p_deadline_checked and p_scam_checked) then
      raise exception 'Complete all five verification checks, including scam and payment-risk screening, before approval';
    end if;
    if v_submission.source_url !~ '^https://[^[:space:]]+$' then
      raise exception 'A valid HTTPS official source is required';
    end if;
    if v_submission.application_url is null or v_submission.application_url !~ '^https://[^[:space:]]+$' then
      raise exception 'A valid direct application URL is required before publication';
    end if;
    if v_submission.application_deadline is not null and v_submission.application_deadline < now() then
      raise exception 'The deadline has passed; update or reject this submission';
    end if;
    if exists (
      select 1 from public.opportunities o
      where lower(trim(coalesce(o.canonical_url, o.source_url, ''))) = lower(trim(v_submission.source_url))
    ) then
      raise exception 'A listing from this source URL already exists; review the existing opportunity instead';
    end if;

    v_slug := left(regexp_replace(lower(v_submission.title), '[^a-z0-9]+', '-', 'g'), 70)
      || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);

    insert into public.opportunities (
      title, slug, organization, description, opportunity_type, country, location, eligibility,
      benefits, application_url, application_deadline, verification_status, status, publication_status,
      published_at, created_by, source_url, source_id, application_requirements, last_verified_at, canonical_url
    ) values (
      v_submission.title, v_slug, v_submission.organization, v_submission.description, v_submission.opportunity_type,
      v_submission.country, v_submission.location, v_submission.eligibility,
      v_submission.benefits, v_submission.application_url, v_submission.application_deadline,
      'pending', 'draft', 'draft', null, auth.uid(), v_submission.source_url, null,
      v_submission.application_requirements, null, lower(trim(v_submission.source_url))
    ) returning id into v_opportunity_id;

    if nullif(btrim(coalesce(v_submission.eligibility,'')), '') is null
       or nullif(btrim(coalesce(v_submission.application_requirements,'')), '') is null then
      raise exception 'Eligibility and application requirements must be supplied before publication';
    end if;

    -- The existing approval RPC expects eligibility and requirements checks.
    -- The provider review's details check covers both fields; application_checked
    -- is separately enforced above for the direct application route.
    v_opportunity_id := public.approve_opportunity(
      v_opportunity_id,
      v_submission.source_url,
      p_notes,
      p_source_checked,
      p_deadline_checked,
      p_details_checked,
      p_details_checked
    );

    update public.opportunity_submissions
    set status = 'approved',
        reviewer_notes = p_notes,
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        published_opportunity_id = v_opportunity_id,
        updated_at = now()
    where id = p_submission_id;
  else
    update public.opportunity_submissions
    set status = p_decision,
        reviewer_notes = p_notes,
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        updated_at = now()
    where id = p_submission_id;
  end if;

  insert into public.opportunity_submission_reviews(submission_id, decision, notes, checks, admin_user_id)
  values (
    p_submission_id,
    p_decision,
    p_notes,
    jsonb_build_object(
      'source', p_source_checked,
      'details', p_details_checked,
      'application', p_application_checked,
      'deadline', p_deadline_checked,
      'scam_and_payment_risk', p_scam_checked
    ),
    auth.uid()
  );

  return v_opportunity_id;
end;
$$;

revoke all on function public.admin_review_provider_submission(uuid, text, text, boolean, boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.admin_review_provider_submission(uuid, text, text, boolean, boolean, boolean, boolean, boolean) to authenticated;
