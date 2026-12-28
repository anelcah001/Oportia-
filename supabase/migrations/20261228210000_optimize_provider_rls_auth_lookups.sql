-- Cache the request identity once per statement instead of re-evaluating auth.uid() per row.
DROP POLICY IF EXISTS submission_reviews_admin_insert ON public.opportunity_submission_reviews;
CREATE POLICY submission_reviews_admin_insert ON public.opportunity_submission_reviews
FOR INSERT TO authenticated
WITH CHECK (public.is_oportia_admin() AND admin_user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS opportunity_submissions_create_member ON public.opportunity_submissions;
CREATE POLICY opportunity_submissions_create_member ON public.opportunity_submissions
FOR INSERT TO authenticated
WITH CHECK (
  submitted_by = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.provider_memberships m
    WHERE m.provider_id = opportunity_submissions.provider_id
      AND m.user_id = (SELECT auth.uid())
      AND m.member_role IN ('owner','editor')
  )
  AND EXISTS (
    SELECT 1 FROM public.provider_profiles pp
    WHERE pp.id = opportunity_submissions.provider_id
      AND pp.verification_status = 'verified'
  )
  AND status IN ('draft','submitted')
  AND reviewer_notes IS NULL AND reviewed_by IS NULL AND reviewed_at IS NULL
  AND published_opportunity_id IS NULL
  AND (status <> 'submitted' OR submitted_at IS NOT NULL)
);

DROP POLICY IF EXISTS opportunity_submissions_update_provider_draft ON public.opportunity_submissions;
CREATE POLICY opportunity_submissions_update_provider_draft ON public.opportunity_submissions
FOR UPDATE TO authenticated
USING (
  status IN ('draft','needs_changes')
  AND EXISTS (
    SELECT 1 FROM public.provider_memberships m
    WHERE m.provider_id = opportunity_submissions.provider_id
      AND m.user_id = (SELECT auth.uid())
      AND m.member_role IN ('owner','editor')
  )
)
WITH CHECK (
  status IN ('draft','needs_changes','submitted')
  AND submitted_by = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.provider_memberships m
    WHERE m.provider_id = opportunity_submissions.provider_id
      AND m.user_id = (SELECT auth.uid())
      AND m.member_role IN ('owner','editor')
  )
);

DROP POLICY IF EXISTS provider_memberships_read_self_or_admin ON public.provider_memberships;
CREATE POLICY provider_memberships_read_self_or_admin ON public.provider_memberships
FOR SELECT TO authenticated
USING (public.is_oportia_admin() OR user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS provider_profiles_create_self ON public.provider_profiles;
CREATE POLICY provider_profiles_create_self ON public.provider_profiles
FOR INSERT TO authenticated
WITH CHECK (created_by = (SELECT auth.uid()) AND verification_status = 'pending');

DROP POLICY IF EXISTS provider_profiles_update_owner_or_admin ON public.provider_profiles;
CREATE POLICY provider_profiles_update_owner_or_admin ON public.provider_profiles
FOR UPDATE TO authenticated
USING (
  public.is_oportia_admin() OR EXISTS (
    SELECT 1 FROM public.provider_memberships m
    WHERE m.provider_id = provider_profiles.id
      AND m.user_id = (SELECT auth.uid())
      AND m.member_role = 'owner'
  )
)
WITH CHECK (
  public.is_oportia_admin() OR EXISTS (
    SELECT 1 FROM public.provider_memberships m
    WHERE m.provider_id = provider_profiles.id
      AND m.user_id = (SELECT auth.uid())
      AND m.member_role = 'owner'
  )
);

DROP POLICY IF EXISTS provider_verification_events_admin_insert ON public.provider_verification_events;
CREATE POLICY provider_verification_events_admin_insert ON public.provider_verification_events
FOR INSERT TO authenticated
WITH CHECK (public.is_oportia_admin() AND admin_user_id = (SELECT auth.uid()));
