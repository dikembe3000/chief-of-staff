-- Version 1.5.5: ISOLATED TEST PROJECT ONLY
-- Run in the SQL Editor of a NEW disposable Supabase project.
-- Never run in the production Chief of Staff project.
-- This reproduces the reviewed production table shape and RLS policies.
-- DO NOT copy production data, production user IDs, or production credentials.
--
-- The authenticated test accounts must be created separately using
-- Supabase Authentication. Do not insert rows directly into auth.users.

BEGIN;

CREATE TABLE public.workspaces (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  revision integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.workspaces FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.workspaces TO authenticated;

CREATE POLICY "Create own workspace"
  ON public.workspaces AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Read own workspace"
  ON public.workspaces AS PERMISSIVE FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Require MFA for workspace access"
  ON public.workspaces AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT (auth.jwt() ->> 'aal')) = 'aal2')
  WITH CHECK ((SELECT (auth.jwt() ->> 'aal')) = 'aal2');

CREATE POLICY "Update own workspace"
  ON public.workspaces AS PERMISSIVE FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

COMMIT;

-- Configuration check. Expected: true,true,true.
SELECT
  c.relrowsecurity AS rls_enabled,
  NOT (
    has_table_privilege('anon','public.workspaces','SELECT')
    OR has_table_privilege('anon','public.workspaces','INSERT')
    OR has_table_privilege('anon','public.workspaces','UPDATE')
    OR has_table_privilege('anon','public.workspaces','DELETE')
  ) AS anon_has_no_table_privileges,
  (
    has_table_privilege('authenticated','public.workspaces','SELECT')
    AND has_table_privilege('authenticated','public.workspaces','INSERT')
    AND has_table_privilege('authenticated','public.workspaces','UPDATE')
    AND NOT has_table_privilege('authenticated','public.workspaces','DELETE')
  ) AS authenticated_has_expected_privileges
FROM pg_class c
WHERE c.oid='public.workspaces'::regclass;
