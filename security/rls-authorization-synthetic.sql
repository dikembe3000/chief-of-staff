-- Version 1.5.5: READ-ONLY production security inspection
-- This REPLACES the earlier fixture INSERT script, which correctly failed
-- because public.workspaces.user_id references auth.users(id).
-- No writes, no fixture creation, no role impersonation, no private JSON reads.
-- Run in the Supabase SQL Editor. Results describe CONFIGURATION ONLY.
-- Actual AAL1/AAL2 and cross-account INSERT tests require an isolated project.

WITH table_security AS (
  SELECT c.relrowsecurity AS rls_enabled,
         c.relforcerowsecurity AS force_rls
  FROM pg_class c
  WHERE c.oid = 'public.workspaces'::regclass
),
grants AS (
  SELECT
    has_table_privilege('anon', 'public.workspaces', 'SELECT') AS anon_select,
    has_table_privilege('anon', 'public.workspaces', 'INSERT') AS anon_insert,
    has_table_privilege('anon', 'public.workspaces', 'UPDATE') AS anon_update,
    has_table_privilege('anon', 'public.workspaces', 'DELETE') AS anon_delete,
    has_table_privilege('authenticated', 'public.workspaces', 'SELECT') AS auth_select,
    has_table_privilege('authenticated', 'public.workspaces', 'INSERT') AS auth_insert,
    has_table_privilege('authenticated', 'public.workspaces', 'UPDATE') AS auth_update,
    has_table_privilege('authenticated', 'public.workspaces', 'DELETE') AS auth_delete
),
policy_info AS (
  SELECT
    count(*) AS policy_count,
    count(*) FILTER (WHERE 'authenticated' = ANY(roles)) AS authenticated_policy_count,
    bool_or(cmd = 'ALL' OR cmd = 'SELECT') AS has_select_policy,
    bool_or(cmd = 'ALL' OR cmd = 'INSERT') AS has_insert_policy,
    bool_or(cmd = 'ALL' OR cmd = 'UPDATE') AS has_update_policy
  FROM pg_policies
  WHERE schemaname = 'public' AND tablename = 'workspaces'
),
fk_info AS (
  SELECT count(*) AS user_fk_count
  FROM pg_constraint c
  WHERE c.conrelid = 'public.workspaces'::regclass
    AND c.contype = 'f'
    AND c.confrelid = 'auth.users'::regclass
)
SELECT
  s.rls_enabled,
  s.force_rls,
  NOT(g.anon_select OR g.anon_insert OR g.anon_update OR g.anon_delete)
    AS anon_has_no_table_privileges,
  g.auth_select AND g.auth_insert AND g.auth_update AND NOT g.auth_delete
    AS authenticated_has_only_expected_table_privileges,
  p.policy_count,
  p.authenticated_policy_count,
  COALESCE(p.has_select_policy, false) AS select_policy_present,
  COALESCE(p.has_insert_policy, false) AS insert_policy_present,
  COALESCE(p.has_update_policy, false) AS update_policy_present,
  f.user_fk_count > 0 AS user_id_references_auth_users
FROM table_security s
CROSS JOIN grants g
CROSS JOIN policy_info p
CROSS JOIN fk_info f;

-- Review exact policy expressions WITHOUT reading any workspace data.
-- Important: policy presence is not proof of ownership or MFA enforcement.
SELECT policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'workspaces'
ORDER BY policyname;
