-- Version 1.5.5: Synthetic Supabase RLS authorization test
-- Run manually in Supabase SQL Editor with an administrator session.
-- Entire script is ONE transaction and ends with ROLLBACK.
-- DO NOT run against institutional data. Does not read or export workspace JSON.
-- If a foreign key requires auth.users rows, stop and run in an isolated test project.
-- No service-role key, JWT, password, or recovery code should be pasted here.
BEGIN;

-- Verify required grants before any synthetic fixture is attempted.
DO $$
BEGIN
  IF has_table_privilege('anon','public.workspaces','SELECT')
     OR has_table_privilege('anon','public.workspaces','INSERT')
     OR has_table_privilege('anon','public.workspaces','UPDATE')
     OR has_table_privilege('anon','public.workspaces','DELETE') THEN
    RAISE EXCEPTION 'FAIL: anon has workspace privileges';
  END IF;
  IF NOT has_table_privilege('authenticated','public.workspaces','SELECT')
     OR NOT has_table_privilege('authenticated','public.workspaces','INSERT')
     OR NOT has_table_privilege('authenticated','public.workspaces','UPDATE')
     OR has_table_privilege('authenticated','public.workspaces','DELETE') THEN
    RAISE EXCEPTION 'FAIL: authenticated privileges are not SELECT/INSERT/UPDATE only';
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid='public.workspaces'::regclass) THEN
    RAISE EXCEPTION 'FAIL: row level security is disabled';
  END IF;
END $$;

-- Two synthetic accounts. Intentionally use UUIDs that must not be real auth users.
-- Do not use actual student/faculty/account UUIDs.
-- Ensure the fixture does not already exist; never overwrite genuine data.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.workspaces
    WHERE user_id IN (
      '00000000-0000-4000-8000-00000000a155'::uuid,
      '00000000-0000-4000-8000-00000000b266'::uuid,
      '00000000-0000-4000-8000-00000000c377'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'FAIL: synthetic test UUID already exists; stop without modifying data';
  END IF;
END $$;

-- Setup synthetic fixture using administrative role. Transaction rollback removes it.
INSERT INTO public.workspaces (user_id, data, revision, updated_at)
VALUES
('00000000-0000-4000-8000-00000000a155'::uuid, '{"security_test":"synthetic-owner"}'::jsonb, 0, now()),
('00000000-0000-4000-8000-00000000b266'::uuid, '{"security_test":"synthetic-other"}'::jsonb, 0, now());

-- If the previous INSERT fails due to a FK to auth.users, ROLLBACK immediately.
-- Do not create or modify real users to make this script work.

-- Assume test account A, before completing MFA.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a155","role":"authenticated","aal":"aal1"}', true);

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM public.workspaces
  WHERE user_id IN ('00000000-0000-4000-8000-00000000a155'::uuid,
                    '00000000-0000-4000-8000-00000000b266'::uuid);
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL: aal1 SELECT returned % synthetic rows', n; END IF;

  UPDATE public.workspaces SET revision = revision + 1
  WHERE user_id='00000000-0000-4000-8000-00000000a155'::uuid;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL: aal1 UPDATE affected % rows', n; END IF;

  BEGIN
    INSERT INTO public.workspaces(user_id,data,revision,updated_at)
    VALUES ('00000000-0000-4000-8000-00000000c377'::uuid,
            '{"security_test":"blocked-aal1"}'::jsonb,0,now());
    RAISE EXCEPTION 'FAIL: aal1 INSERT unexpectedly succeeded';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- Test account A after MFA; INSERT a synthetic owner record.
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a155","role":"authenticated","aal":"aal2"}', true);

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM public.workspaces
  WHERE user_id='00000000-0000-4000-8000-00000000a155'::uuid;
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL: aal2 did not see own synthetic row'; END IF;

  SELECT count(*) INTO n FROM public.workspaces
  WHERE user_id='00000000-0000-4000-8000-00000000b266'::uuid;
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL: aal2 saw another synthetic account'; END IF;

  UPDATE public.workspaces SET revision=revision+1
  WHERE user_id='00000000-0000-4000-8000-00000000a155'::uuid;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL: aal2 own UPDATE affected % rows', n; END IF;

  UPDATE public.workspaces SET revision=revision+1
  WHERE user_id='00000000-0000-4000-8000-00000000b266'::uuid;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL: aal2 cross-account UPDATE affected % rows', n; END IF;

  BEGIN
    INSERT INTO public.workspaces(user_id,data,revision,updated_at)
    VALUES ('00000000-0000-4000-8000-00000000c377'::uuid,
            '{"security_test":"blocked-other-owner"}'::jsonb,0,now());
    RAISE EXCEPTION 'FAIL: cross-account INSERT unexpectedly succeeded';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

END $$;

-- Test that an aal2 user CAN insert a row owned by that same user.
-- Uses a third synthetic account C to avoid the primary-key constraint.
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000c377","role":"authenticated","aal":"aal2"}', true);
DO $$
DECLARE n bigint;
BEGIN
  INSERT INTO public.workspaces(user_id,data,revision,updated_at)
  VALUES ('00000000-0000-4000-8000-00000000c377'::uuid,
          '{"security_test":"allowed-own-insert"}'::jsonb,0,now());
  SELECT count(*) INTO n FROM public.workspaces
  WHERE user_id='00000000-0000-4000-8000-00000000c377'::uuid;
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL: aal2 could not INSERT and read own row'; END IF;
END $$;

-- Test B has MFA, but cannot read or change account A's workspace.
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000b266","role":"authenticated","aal":"aal2"}', true);
DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM public.workspaces
  WHERE user_id='00000000-0000-4000-8000-00000000a155'::uuid;
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL: account B read account A row'; END IF;
  UPDATE public.workspaces SET revision=revision+1
  WHERE user_id='00000000-0000-4000-8000-00000000a155'::uuid;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL: account B changed account A row'; END IF;
END $$;

-- Always end by rolling back ALL synthetic fixtures and updates.
ROLLBACK;
