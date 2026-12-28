-- Provider submission portal: provider accounts are separate from administrators.
-- Submissions remain private until an administrator verifies and publishes them.

create table if not exists public.provider_profiles (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete restrict,
  provider_type text not null check (provider_type in ('organization','company','individual','recruiter')),
  display_name text not null check (length(btrim(display_name)) between 2 and 160),
  legal_name text,
  website_url text,
  contact_email text not null,
  country text,
  description text,
  verification_status text not null default 'pending'
    check (verification_status in ('pending','verified','rejected','suspended')),
  verification_notes text,
  verified_at timestamptz,
  verified_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.provider_memberships (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  member_role text not null default 'owner' check (member_role in ('owner','editor','viewer')),
  created_at timestamptz not null default now(),
  unique(provider_id,user_id)
);

create table if not exists public.opportunity_submissions (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles(id) on delete restrict,
  submitted_by uuid not null references auth.users(id) on delete restrict,
  title text not null check (length(btrim(title)) between 5 and 240),
  organization text not null check (length(btrim(organization)) between 2 and 200),
  opportunity_type text not null check (length(btrim(opportunity_type)) between 2 and 80),
  description text not null check (length(btrim(description)) between 30 and 20000),
  source_url text not null check (source_url ~ '^https://[^[:space:]]+$'),
  application_url text check (application_url is null or application_url ~ '^https://[^[:space:]]+$'),
  application_deadline timestamptz,
  country text,
  location text,
  eligibility text,
  benefits text,
  application_requirements text,
  status text not null default 'draft'
    check (status in ('draft','submitted','under_review','needs_changes','approved','rejected','withdrawn')),
  reviewer_notes text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  published_opportunity_id uuid references public.opportunities(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz,
  check (status <> 'submitted' or submitted_at is not null)
);

create index if not exists provider_memberships_user_idx on public.provider_memberships(user_id,provider_id);
create index if not exists opportunity_submissions_provider_idx on public.opportunity_submissions(provider_id,created_at desc);
create index if not exists opportunity_submissions_review_idx on public.opportunity_submissions(status,submitted_at);

create or replace function public.is_oportia_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

create or replace function public.is_provider_member(p_provider_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.provider_memberships m
    where m.provider_id = p_provider_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.add_provider_owner_membership()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.provider_memberships(provider_id,user_id,member_role)
  values (new.id,new.created_by,'owner')
  on conflict (provider_id,user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists provider_profile_add_owner on public.provider_profiles;
create trigger provider_profile_add_owner
after insert on public.provider_profiles
for each row execute function public.add_provider_owner_membership();

create or replace function public.touch_provider_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end; $$;

drop trigger if exists provider_profiles_touch_updated_at on public.provider_profiles;
create trigger provider_profiles_touch_updated_at before update on public.provider_profiles
for each row execute function public.touch_provider_updated_at();

drop trigger if exists opportunity_submissions_touch_updated_at on public.opportunity_submissions;
create trigger opportunity_submissions_touch_updated_at before update on public.opportunity_submissions
for each row execute function public.touch_provider_updated_at();

alter table public.provider_profiles enable row level security;
alter table public.provider_memberships enable row level security;
alter table public.opportunity_submissions enable row level security;

drop policy if exists provider_profiles_read_member_or_admin on public.provider_profiles;
create policy provider_profiles_read_member_or_admin on public.provider_profiles
for select to authenticated using (public.is_oportia_admin() or public.is_provider_member(id));

drop policy if exists provider_profiles_create_self on public.provider_profiles;
create policy provider_profiles_create_self on public.provider_profiles
for insert to authenticated with check (created_by = auth.uid() and verification_status = 'pending');

drop policy if exists provider_profiles_update_owner_or_admin on public.provider_profiles;
create policy provider_profiles_update_owner_or_admin on public.provider_profiles
for update to authenticated
using (public.is_oportia_admin() or exists (
  select 1 from public.provider_memberships m
  where m.provider_id = id and m.user_id = auth.uid() and m.member_role = 'owner'
))
with check (public.is_oportia_admin() or exists (
  select 1 from public.provider_memberships m
  where m.provider_id = id and m.user_id = auth.uid() and m.member_role = 'owner'
));

drop policy if exists provider_memberships_read_self_or_admin on public.provider_memberships;
create policy provider_memberships_read_self_or_admin on public.provider_memberships
for select to authenticated using (public.is_oportia_admin() or user_id = auth.uid());

drop policy if exists provider_memberships_admin_manage on public.provider_memberships;
create policy provider_memberships_admin_manage on public.provider_memberships
for all to authenticated using (public.is_oportia_admin()) with check (public.is_oportia_admin());

drop policy if exists opportunity_submissions_read_member_or_admin on public.opportunity_submissions;
create policy opportunity_submissions_read_member_or_admin on public.opportunity_submissions
for select to authenticated using (public.is_oportia_admin() or public.is_provider_member(provider_id));

drop policy if exists opportunity_submissions_create_member on public.opportunity_submissions;
create policy opportunity_submissions_create_member on public.opportunity_submissions
for insert to authenticated with check (
  submitted_by = auth.uid()
  and public.is_provider_member(provider_id)
  and exists (select 1 from public.provider_profiles pp where pp.id = provider_id and pp.verification_status = 'verified')
  and status in ('draft','submitted')
  and reviewer_notes is null and reviewed_by is null and reviewed_at is null
  and published_opportunity_id is null
  and (status <> 'submitted' or submitted_at is not null)
);

drop policy if exists opportunity_submissions_update_provider_draft on public.opportunity_submissions;
create policy opportunity_submissions_update_provider_draft on public.opportunity_submissions
for update to authenticated
using (
  public.is_provider_member(provider_id)
  and status in ('draft','needs_changes')
)
with check (
  public.is_provider_member(provider_id)
  and status in ('draft','needs_changes','submitted')
  and submitted_by = auth.uid()
);

drop policy if exists opportunity_submissions_admin_manage on public.opportunity_submissions;
create policy opportunity_submissions_admin_manage on public.opportunity_submissions
for all to authenticated using (public.is_oportia_admin()) with check (public.is_oportia_admin());

-- Keep provider accounts and submissions private; only administrators can publish to opportunities.
revoke all on public.provider_profiles, public.provider_memberships, public.opportunity_submissions from anon;
grant select on public.provider_profiles to authenticated;
grant insert (created_by,provider_type,display_name,legal_name,website_url,contact_email,country,description) on public.provider_profiles to authenticated;
grant update (display_name,legal_name,website_url,contact_email,country,description) on public.provider_profiles to authenticated;
grant select on public.provider_memberships to authenticated;
grant select, insert on public.opportunity_submissions to authenticated;
grant update (title,organization,opportunity_type,description,source_url,application_url,application_deadline,country,location,eligibility,benefits,application_requirements,status,submitted_at) on public.opportunity_submissions to authenticated;

revoke all on function public.is_oportia_admin() from public, anon;
revoke all on function public.is_provider_member(uuid) from public, anon;
grant execute on function public.is_oportia_admin() to authenticated;
grant execute on function public.is_provider_member(uuid) to authenticated;
