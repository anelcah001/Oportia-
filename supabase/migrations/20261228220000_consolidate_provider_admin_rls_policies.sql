-- Consolidate provider/admin permissive policies without changing effective access.
-- Admin access remains explicit; provider membership rules remain owner/editor scoped.

DROP POLICY IF EXISTS opportunity_submissions_admin_manage ON public.opportunity_submissions;

ALTER POLICY opportunity_submissions_create_member
ON public.opportunity_submissions
WITH CHECK (
  public.is_oportia_admin()
  OR (
    submitted_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.provider_memberships m
      WHERE m.provider_id = opportunity_submissions.provider_id
        AND m.user_id = (SELECT auth.uid())
        AND m.member_role IN ('owner', 'editor')
    )
    AND EXISTS (
      SELECT 1
      FROM public.provider_profiles pp
      WHERE pp.id = opportunity_submissions.provider_id
        AND pp.verification_status = 'verified'
    )
    AND status IN ('draft', 'submitted')
    AND reviewer_notes IS NULL
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND published_opportunity_id IS NULL
    AND (status <> 'submitted' OR submitted_at IS NOT NULL)
  )
);

ALTER POLICY opportunity_submissions_update_provider_draft
ON public.opportunity_submissions
USING (
  public.is_oportia_admin()
  OR (
    status IN ('draft', 'needs_changes')
    AND EXISTS (
      SELECT 1
      FROM public.provider_memberships m
      WHERE m.provider_id = opportunity_submissions.provider_id
        AND m.user_id = (SELECT auth.uid())
        AND m.member_role IN ('owner', 'editor')
    )
  )
)
WITH CHECK (
  public.is_oportia_admin()
  OR (
    status IN ('draft', 'needs_changes', 'submitted')
    AND submitted_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.provider_memberships m
      WHERE m.provider_id = opportunity_submissions.provider_id
        AND m.user_id = (SELECT auth.uid())
        AND m.member_role IN ('owner', 'editor')
    )
  )
);

CREATE POLICY opportunity_submissions_admin_delete
ON public.opportunity_submissions
FOR DELETE
TO authenticated
USING (public.is_oportia_admin());

-- The SELECT policy already grants admins and provider members their intended reads.
DROP POLICY IF EXISTS provider_memberships_admin_manage ON public.provider_memberships;

CREATE POLICY provider_memberships_admin_insert
ON public.provider_memberships
FOR INSERT
TO authenticated
WITH CHECK (public.is_oportia_admin());

CREATE POLICY provider_memberships_admin_update
ON public.provider_memberships
FOR UPDATE
TO authenticated
USING (public.is_oportia_admin())
WITH CHECK (public.is_oportia_admin());

CREATE POLICY provider_memberships_admin_delete
ON public.provider_memberships
FOR DELETE
TO authenticated
USING (public.is_oportia_admin());
