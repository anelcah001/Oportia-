-- Prevent incomplete provider submissions from entering review or being approved.
-- Drafts and needs-changes records may remain incomplete while providers prepare corrections.
alter table public.opportunity_submissions
  add constraint opportunity_submissions_complete_when_submitted
  check (
    status not in ('submitted','under_review','approved')
    or (
      application_url is not null
      and length(btrim(coalesce(eligibility,''))) > 0
      and length(btrim(coalesce(application_requirements,''))) > 0
    )
  );