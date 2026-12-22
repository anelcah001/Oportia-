create or replace view public.admin_opportunity_quality_queue
with (security_invoker = true)
as
select
  o.id,
  o.title,
  o.organization,
  o.source_id,
  s.name as source_name,
  o.verification_status,
  o.status,
  o.publication_status,
  o.application_deadline,
  o.application_url,
  o.source_url,
  o.eligibility,
  o.eligible_countries,
  o.application_requirements,
  o.description,
  o.last_verified_at,
  o.discovered_at,
  o.created_at,
  (o.application_deadline is not null and o.application_deadline < now()) as deadline_passed,
  array_remove(array[
    case when nullif(trim(o.title), '') is null then 'missing_title' end,
    case when nullif(trim(o.organization), '') is null then 'missing_organization' end,
    case when nullif(trim(o.description), '') is null then 'missing_description' end,
    case when nullif(trim(o.eligibility), '') is null and coalesce(cardinality(o.eligible_countries),0)=0 then 'missing_eligibility' end,
    case when nullif(trim(o.application_requirements), '') is null then 'missing_requirements' end,
    case when nullif(trim(o.application_url), '') is null then 'missing_application_url' end,
    case when nullif(trim(o.source_url), '') is null then 'missing_source_url' end,
    case when o.application_deadline is not null and o.application_deadline < now() then 'deadline_passed' end,
    case when o.last_verified_at is null then 'not_verified' end
  ]::text[], null) as quality_flags,
  (
    nullif(trim(o.title), '') is not null
    and nullif(trim(o.organization), '') is not null
    and nullif(trim(o.description), '') is not null
    and (nullif(trim(o.eligibility), '') is not null or coalesce(cardinality(o.eligible_countries),0)>0)
    and nullif(trim(o.application_requirements), '') is not null
    and nullif(trim(o.application_url), '') is not null
    and nullif(trim(o.source_url), '') is not null
    and (o.application_deadline is null or o.application_deadline >= now())
  ) as content_ready_for_human_review
from public.opportunities o
left join public.oportia_sources s on s.id = o.source_id
where o.verification_status <> 'verified'
   or o.status <> 'published'
   or o.publication_status <> 'published';

create or replace view public.admin_source_operations_health
with (security_invoker = true)
as
select
  s.id,
  s.name,
  s.url,
  s.source_type,
  s.country,
  s.collection_method,
  s.check_frequency,
  s.active,
  s.feed_url,
  s.last_checked_at,
  count(o.id)::integer as total_opportunities,
  count(o.id) filter (where o.verification_status = 'pending')::integer as pending_verification,
  count(o.id) filter (where o.verification_status = 'verified' and o.status = 'published' and o.publication_status = 'published')::integer as published_opportunities,
  count(o.id) filter (where o.application_deadline is not null and o.application_deadline < now())::integer as expired_opportunities,
  case
    when not s.active then 'inactive'
    when s.last_checked_at is null then 'never_checked'
    when s.last_checked_at < now() - interval '14 days' then 'stale'
    when nullif(trim(s.feed_url), '') is null then 'manual_or_unconfigured'
    else 'recently_checked'
  end as operations_status
from public.oportia_sources s
left join public.opportunities o on o.source_id = s.id
group by s.id, s.name, s.url, s.source_type, s.country, s.collection_method, s.check_frequency, s.active, s.feed_url, s.last_checked_at;

revoke all on public.admin_opportunity_quality_queue from public, anon, authenticated;
revoke all on public.admin_source_operations_health from public, anon, authenticated;
grant select on public.admin_opportunity_quality_queue to authenticated;
grant select on public.admin_source_operations_health to authenticated;
