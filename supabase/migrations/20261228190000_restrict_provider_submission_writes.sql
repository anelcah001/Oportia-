-- View-only provider members may read but must not create or edit submissions.
drop policy if exists opportunity_submissions_create_member on public.opportunity_submissions;
create policy opportunity_submissions_create_member
on public.opportunity_submissions
for insert to authenticated
with check (
  submitted_by = auth.uid()
  and exists (
    select 1 from public.provider_memberships m
    where m.provider_id = opportunity_submissions.provider_id
      and m.user_id = auth.uid()
      and m.member_role in ('owner','editor')
  )
  and exists (
    select 1 from public.provider_profiles pp
    where pp.id = opportunity_submissions.provider_id
      and pp.verification_status = 'verified'
  )
  and status in ('draft','submitted')
  and reviewer_notes is null and reviewed_by is null and reviewed_at is null
  and published_opportunity_id is null
  and (status <> 'submitted' or submitted_at is not null)
);

drop policy if exists opportunity_submissions_update_provider_draft on public.opportunity_submissions;
create policy opportunity_submissions_update_provider_draft
on public.opportunity_submissions
for update to authenticated
using (
  status in ('draft','needs_changes')
  and exists (
    select 1 from public.provider_memberships m
    where m.provider_id = opportunity_submissions.provider_id
      and m.user_id = auth.uid()
      and m.member_role in ('owner','editor')
  )
)
with check (
  status in ('draft','needs_changes','submitted')
  and submitted_by = auth.uid()
  and exists (
    select 1 from public.provider_memberships m
    where m.provider_id = opportunity_submissions.provider_id
      and m.user_id = auth.uid()
      and m.member_role in ('owner','editor')
  )
);