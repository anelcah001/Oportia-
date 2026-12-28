-- Correct owner membership correlation in provider profile update RLS.
-- The prior unqualified "id" resolved to provider_memberships.id inside the subquery.
drop policy if exists provider_profiles_update_owner_or_admin on public.provider_profiles;

create policy provider_profiles_update_owner_or_admin
on public.provider_profiles
for update
to authenticated
using (
  public.is_oportia_admin()
  or exists (
    select 1
    from public.provider_memberships m
    where m.provider_id = provider_profiles.id
      and m.user_id = auth.uid()
      and m.member_role = 'owner'
  )
)
with check (
  public.is_oportia_admin()
  or exists (
    select 1
    from public.provider_memberships m
    where m.provider_id = provider_profiles.id
      and m.user_id = auth.uid()
      and m.member_role = 'owner'
  )
);
