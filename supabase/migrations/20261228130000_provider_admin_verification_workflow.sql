create table if not exists public.provider_verification_events (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles(id) on delete restrict,
  action text not null check (action in ('verified','rejected','suspended','reinstated')),
  notes text,
  admin_user_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
create table if not exists public.opportunity_submission_reviews (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.opportunity_submissions(id) on delete restrict,
  decision text not null check (decision in ('approved','needs_changes','rejected')),
  notes text,
  checks jsonb not null default '{}'::jsonb,
  admin_user_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
create index if not exists provider_verification_events_provider_idx on public.provider_verification_events(provider_id,created_at desc);
create index if not exists submission_reviews_submission_idx on public.opportunity_submission_reviews(submission_id,created_at desc);

alter table public.provider_verification_events enable row level security;
alter table public.opportunity_submission_reviews enable row level security;
drop policy if exists provider_verification_events_read_member_admin on public.provider_verification_events;
create policy provider_verification_events_read_member_admin on public.provider_verification_events
for select to authenticated using (public.is_oportia_admin() or public.is_provider_member(provider_id));
drop policy if exists provider_verification_events_admin_insert on public.provider_verification_events;
create policy provider_verification_events_admin_insert on public.provider_verification_events
for insert to authenticated with check (public.is_oportia_admin() and admin_user_id = auth.uid());
drop policy if exists submission_reviews_read_provider_admin on public.opportunity_submission_reviews;
create policy submission_reviews_read_provider_admin on public.opportunity_submission_reviews
for select to authenticated using (
  public.is_oportia_admin() or exists (
    select 1 from public.opportunity_submissions s
    where s.id = submission_id and public.is_provider_member(s.provider_id)
  )
);
drop policy if exists submission_reviews_admin_insert on public.opportunity_submission_reviews;
create policy submission_reviews_admin_insert on public.opportunity_submission_reviews
for insert to authenticated with check (public.is_oportia_admin() and admin_user_id = auth.uid());
grant select on public.provider_verification_events, public.opportunity_submission_reviews to authenticated;

create or replace function public.admin_set_provider_status(
  p_provider_id uuid, p_status text, p_notes text default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_action text;
begin
  if not public.is_oportia_admin() then raise exception 'Administrator access required'; end if;
  if p_status not in ('verified','rejected','suspended','pending') then raise exception 'Invalid provider status'; end if;
  if p_status <> 'pending' and length(btrim(coalesce(p_notes,''))) < 12 then raise exception 'Record at least 12 characters of provider verification evidence or reason'; end if;
  update public.provider_profiles
  set verification_status = p_status,
      verification_notes = p_notes,
      verified_at = case when p_status = 'verified' then now() else null end,
      verified_by = case when p_status = 'verified' then auth.uid() else null end,
      updated_at = now()
  where id = p_provider_id;
  if not found then raise exception 'Provider profile not found'; end if;
  v_action := case when p_status = 'pending' then 'reinstated' else p_status end;
  insert into public.provider_verification_events(provider_id,action,notes,admin_user_id)
  values(p_provider_id,v_action,p_notes,auth.uid());
end;
$$;

create or replace function public.admin_review_provider_submission(
  p_submission_id uuid,
  p_decision text,
  p_notes text default null,
  p_source_checked boolean default false,
  p_details_checked boolean default false,
  p_application_checked boolean default false,
  p_deadline_checked boolean default false
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_submission public.opportunity_submissions%rowtype;
  v_provider public.provider_profiles%rowtype;
  v_opportunity_id uuid;
  v_slug text;
begin
  if not public.is_oportia_admin() then raise exception 'Administrator access required'; end if;
  if p_decision not in ('approved','needs_changes','rejected') then raise exception 'Invalid review decision'; end if;
  if length(btrim(coalesce(p_notes,''))) < 12 then raise exception 'Record at least 12 characters of review evidence or decision rationale'; end if;
  select * into v_submission from public.opportunity_submissions where id = p_submission_id for update;
  if not found then raise exception 'Submission not found'; end if;
  if v_submission.status not in ('submitted','under_review') then raise exception 'Only newly submitted or actively reviewed opportunities can receive a final decision'; end if;
  select * into v_provider from public.provider_profiles where id = v_submission.provider_id;
  if not found then raise exception 'Provider profile not found'; end if;

  if p_decision = 'approved' then
    if v_provider.verification_status <> 'verified' then raise exception 'Verify the provider identity before approving an opportunity'; end if;
    if not (p_source_checked and p_details_checked and p_application_checked and p_deadline_checked) then
      raise exception 'Complete all opportunity verification checks before approval';
    end if;
    if v_submission.source_url !~ '^https://[^[:space:]]+$' then raise exception 'A valid HTTPS official source is required'; end if;
    if v_submission.application_url is null then raise exception 'A direct application URL is required before publication'; end if;
    if v_submission.application_url !~ '^https://[^[:space:]]+$' then raise exception 'Invalid application URL'; end if;
    if v_submission.application_deadline is not null and v_submission.application_deadline < now() then raise exception 'The deadline has passed; update or reject this submission';
    end if;
    if exists(select 1 from public.opportunities o where lower(trim(coalesce(o.canonical_url,o.source_url,''))) = lower(trim(v_submission.source_url))) then
      raise exception 'A listing from this source URL already exists; review the existing opportunity instead';
    end if;
    v_slug := left(regexp_replace(lower(v_submission.title),'[^a-z0-9]+','-','g'),70) || '-' || substr(replace(gen_random_uuid()::text,'-',''),1,8);
    insert into public.opportunities(
      title,slug,organization,description,opportunity_type,country,location,eligibility,
      benefits,application_url,application_deadline,verification_status,status,publication_status,
      published_at,created_by,source_url,source_id,application_requirements,last_verified_at,canonical_url
    ) values (
      v_submission.title,v_slug,v_submission.organization,v_submission.description,v_submission.opportunity_type,
      v_submission.country,v_submission.location,v_submission.eligibility,v_submission.benefits,
      v_submission.application_url,v_submission.application_deadline,'pending','draft','draft',
      null,v_submission.submitted_by,v_submission.source_url,null,v_submission.application_requirements,null,
      lower(trim(v_submission.source_url))
    ) returning id into v_opportunity_id;
    v_opportunity_id := public.approve_opportunity(
      v_opportunity_id,v_submission.source_url,p_notes,
      p_source_checked,p_deadline_checked,p_details_checked,p_application_checked
    );
    update public.opportunity_submissions
    set status='approved',reviewer_notes=p_notes,reviewed_by=auth.uid(),reviewed_at=now(),
        published_opportunity_id=v_opportunity_id,updated_at=now()
    where id=p_submission_id;
  else
    update public.opportunity_submissions
    set status=p_decision,reviewer_notes=p_notes,reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
    where id=p_submission_id;
  end if;

  insert into public.opportunity_submission_reviews(submission_id,decision,notes,checks,admin_user_id)
  values(p_submission_id,p_decision,p_notes,jsonb_build_object(
    'source',p_source_checked,'details',p_details_checked,
    'application',p_application_checked,'deadline',p_deadline_checked
  ),auth.uid());
  return v_opportunity_id;
end;
$$;

revoke all on function public.admin_set_provider_status(uuid,text,text) from public, anon;
revoke all on function public.admin_review_provider_submission(uuid,text,text,boolean,boolean,boolean,boolean) from public, anon;
grant execute on function public.admin_set_provider_status(uuid,text,text) to authenticated;
grant execute on function public.admin_review_provider_submission(uuid,text,text,boolean,boolean,boolean,boolean) to authenticated;
 then raise exception 'Invalid application URL'; end if;
    if v_submission.application_deadline is not null and v_submission.application_deadline < now() then raise exception 'The deadline has passed; update or reject this submission';
    end if;
    if exists(select 1 from public.opportunities o where lower(trim(coalesce(o.canonical_url,o.source_url,''))) = lower(trim(v_submission.source_url))) then
      raise exception 'A listing from this source URL already exists; review the existing opportunity instead';
    end if;
    v_slug := left(regexp_replace(lower(v_submission.title),'[^a-z0-9]+','-','g'),70) || '-' || substr(replace(gen_random_uuid()::text,'-',''),1,8);
    insert into public.opportunities(
      title,slug,organization,description,opportunity_type,country,location,eligibility,
      benefits,application_url,application_deadline,verification_status,status,publication_status,
      published_at,created_by,source_url,source_id,application_requirements,last_verified_at,canonical_url
    ) values (
      v_submission.title,v_slug,v_submission.organization,v_submission.description,v_submission.opportunity_type,
      v_submission.country,v_submission.location,v_submission.eligibility,v_submission.benefits,
      v_submission.application_url,v_submission.application_deadline,'verified','published','published',
      now(),v_submission.submitted_by,v_submission.source_url,null,v_submission.application_requirements,now(),
      lower(trim(v_submission.source_url))
    ) returning id into v_opportunity_id;
    update public.opportunity_submissions
    set status='approved',reviewer_notes=p_notes,reviewed_by=auth.uid(),reviewed_at=now(),
        published_opportunity_id=v_opportunity_id,updated_at=now()
    where id=p_submission_id;
  else
    update public.opportunity_submissions
    set status=p_decision,reviewer_notes=p_notes,reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
    where id=p_submission_id;
  end if;

  insert into public.opportunity_submission_reviews(submission_id,decision,notes,checks,admin_user_id)
  values(p_submission_id,p_decision,p_notes,jsonb_build_object(
    'source',p_source_checked,'details',p_details_checked,
    'application',p_application_checked,'deadline',p_deadline_checked
  ),auth.uid());
  return v_opportunity_id;
end;
$$;

revoke all on function public.admin_set_provider_status(uuid,text,text) from public, anon;
revoke all on function public.admin_review_provider_submission(uuid,text,text,boolean,boolean,boolean,boolean) from public, anon;
grant execute on function public.admin_set_provider_status(uuid,text,text) to authenticated;
grant execute on function public.admin_review_provider_submission(uuid,text,text,boolean,boolean,boolean,boolean) to authenticated;
 then raise exception 'Invalid application URL'; end if;
    if v_submission.application_deadline is not null and v_submission.application_deadline < now() then raise exception 'The deadline has passed; update or reject this submission';
    end if;
    if exists(select 1 from public.opportunities o where lower(trim(coalesce(o.canonical_url,o.source_url,''))) = lower(trim(v_submission.source_url))) then
      raise exception 'A listing from this source URL already exists; review the existing opportunity instead';
    end if;
    v_slug := left(regexp_replace(lower(v_submission.title),'[^a-z0-9]+','-','g'),70) || '-' || substr(replace(gen_random_uuid()::text,'-',''),1,8);
    insert into public.opportunities(
      title,slug,organization,description,opportunity_type,country,location,eligibility,
      benefits,application_url,application_deadline,verification_status,status,publication_status,
      published_at,created_by,source_url,source_id,application_requirements,last_verified_at,canonical_url
    ) values (
      v_submission.title,v_slug,v_submission.organization,v_submission.description,v_submission.opportunity_type,
      v_submission.country,v_submission.location,v_submission.eligibility,v_submission.benefits,
      v_submission.application_url,v_submission.application_deadline,'verified','published','published',
      now(),v_submission.submitted_by,v_submission.source_url,null,v_submission.application_requirements,now(),
      lower(trim(v_submission.source_url))
    ) returning id into v_opportunity_id;
    update public.opportunity_submissions
    set status='approved',reviewer_notes=p_notes,reviewed_by=auth.uid(),reviewed_at=now(),
        published_opportunity_id=v_opportunity_id,updated_at=now()
    where id=p_submission_id;
  else
    update public.opportunity_submissions
    set status=p_decision,reviewer_notes=p_notes,reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
    where id=p_submission_id;
  end if;

  insert into public.opportunity_submission_reviews(submission_id,decision,notes,checks,admin_user_id)
  values(p_submission_id,p_decision,p_notes,jsonb_build_object(
    'source',p_source_checked,'details',p_details_checked,
    'application',p_application_checked,'deadline',p_deadline_checked
  ),auth.uid());
  return v_opportunity_id;
end;
$$;

revoke all on function public.admin_set_provider_status(uuid,text,text) from public, anon;
revoke all on function public.admin_review_provider_submission(uuid,text,text,boolean,boolean,boolean,boolean) from public, anon;
grant execute on function public.admin_set_provider_status(uuid,text,text) to authenticated;
grant execute on function public.admin_review_provider_submission(uuid,text,text,boolean,boolean,boolean,boolean) to authenticated;
 then raise exception 'Invalid application URL'; end if;
    if v_submission.application_deadline is not null and v_submission.application_deadline < now() then raise exception 'The deadline has passed; update or reject this submission';
    end if;
    if exists(select 1 from public.opportunities o where lower(trim(coalesce(o.canonical_url,o.source_url,''))) = lower(trim(v_submission.source_url))) then
      raise exception 'A listing from this source URL already exists; review the existing opportunity instead';
    end if;
    v_slug := left(regexp_replace(lower(v_submission.title),'[^a-z0-9]+','-','g'),70) || '-' || substr(replace(gen_random_uuid()::text,'-',''),1,8);
    insert into public.opportunities(
      title,slug,organization,description,opportunity_type,country,location,eligibility,
      benefits,application_url,application_deadline,verification_status,status,publication_status,
      published_at,created_by,source_url,source_id,application_requirements,last_verified_at,canonical_url
    ) values (
      v_submission.title,v_slug,v_submission.organization,v_submission.description,v_submission.opportunity_type,
      v_submission.country,v_submission.location,v_submission.eligibility,v_submission.benefits,
      v_submission.application_url,v_submission.application_deadline,'verified','published','published',
      now(),v_submission.submitted_by,v_submission.source_url,null,v_submission.application_requirements,now(),
      lower(trim(v_submission.source_url))
    ) returning id into v_opportunity_id;
    update public.opportunity_submissions
    set status='approved',reviewer_notes=p_notes,reviewed_by=auth.uid(),reviewed_at=now(),
        published_opportunity_id=v_opportunity_id,updated_at=now()
    where id=p_submission_id;
  else
    update public.opportunity_submissions
    set status=p_decision,reviewer_notes=p_notes,reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
    where id=p_submission_id;
  end if;

  insert into public.opportunity_submission_reviews(submission_id,decision,notes,checks,admin_user_id)
  values(p_submission_id,p_decision,p_notes,jsonb_build_object(
    'source',p_source_checked,'details',p_details_checked,
    'application',p_application_checked,'deadline',p_deadline_checked
  ),auth.uid());
  return v_opportunity_id;
end;
$$;

revoke all on function public.admin_set_provider_status(uuid,text,text) from public, anon;
revoke all on function public.admin_review_provider_submission(uuid,text,text,boolean,boolean,boolean,boolean) from public, anon;
grant execute on function public.admin_set_provider_status(uuid,text,text) to authenticated;
grant execute on function public.admin_review_provider_submission(uuid,text,text,boolean,boolean,boolean,boolean) to authenticated;
