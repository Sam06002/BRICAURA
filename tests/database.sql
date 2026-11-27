BEGIN;

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES ('10000000-0000-0000-0000-000000000001', 'agent@example.test', '{"agency_name":" QA Agency ","role":"admin"}'),
       ('10000000-0000-0000-0000-000000000002', 'second-agent@example.test', '{}');

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '10000000-0000-0000-0000-000000000001';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND agency_name = 'QA Agency' AND role = 'agent') THEN
    RAISE EXCEPTION 'Profile trigger did not persist agency with a server-controlled role';
  END IF;
  IF has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE')
     OR has_column_privilege('authenticated', 'public.profiles', 'email', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.profiles', 'INSERT')
     OR has_function_privilege('authenticated', 'public.handle_new_user()', 'EXECUTE') THEN
    RAISE EXCEPTION 'Privileged profile fields or trigger are accessible';
  END IF;
END;
$$;

UPDATE public.profiles SET agency_name = 'Updated agency' WHERE id = auth.uid();

INSERT INTO public.properties (
  location, type, rent, deposit, furnishing, available_from, owner_name, owner_contact, created_by
) VALUES
  ('Sargasan', '2BHK', 20000, 20000, 'Unfurnished', current_date, 'First Owner', '098765 43210', auth.uid()),
  ('Kudasan', '2BHK', 22000, 22000, 'Unfurnished', current_date, 'First Owner', '+91 9876543210', auth.uid());

DO $$
BEGIN
  IF (SELECT count(*) FROM public.owners) <> 1
     OR (SELECT count(*) FROM public.properties WHERE owner_id IS NOT NULL) <> 2 THEN
    RAISE EXCEPTION 'Properties did not link to a shared owner';
  END IF;
END;
$$;

UPDATE public.owners SET name = 'Updated Owner';

DO $$
BEGIN
  IF (SELECT count(*) FROM public.properties WHERE owner_name = 'Updated Owner') <> 2 THEN
    RAISE EXCEPTION 'Owner update did not synchronize property names';
  END IF;
END;
$$;

DELETE FROM public.owners;

DO $$
BEGIN
  IF (SELECT count(*) FROM public.properties WHERE owner_id IS NULL AND owner_name = 'Updated Owner') <> 2 THEN
    RAISE EXCEPTION 'Owner deletion did not preserve the detached listings';
  END IF;
END;
$$;

DO $$
BEGIN
  BEGIN
    INSERT INTO public.properties (
      location, type, rent, deposit, furnishing, available_from, owner_name, owner_contact, created_by
    ) VALUES ('Invalid fixture', '2BHK', -1, 0, 'Unfurnished', current_date, 'New Owner', '5555555555', auth.uid());
    RAISE EXCEPTION 'Invalid rent was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  IF EXISTS (SELECT 1 FROM public.owners WHERE phone = '5555555555') THEN
    RAISE EXCEPTION 'Failed property insertion left an owner behind';
  END IF;
END;
$$;

INSERT INTO public.owners (id, created_by, name, phone)
VALUES ('10000000-1000-0000-0000-000000000001', auth.uid(), 'Account one owner', '9123456799');

SET LOCAL request.jwt.claim.sub = '10000000-0000-0000-0000-000000000002';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.properties) THEN
    RAISE EXCEPTION 'An account could see another account’s listings';
  END IF;
  UPDATE public.properties SET rent = 1;
  IF FOUND THEN RAISE EXCEPTION 'Cross-account update affected rows'; END IF;

  DELETE FROM public.properties;
  IF FOUND THEN RAISE EXCEPTION 'Cross-account delete affected rows'; END IF;

  BEGIN
    INSERT INTO public.owners (created_by, name, phone)
    VALUES ('10000000-0000-0000-0000-000000000001', 'Fixture', '9876543210');
    RAISE EXCEPTION 'Cross-account insert accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.properties (
      location, type, rent, deposit, furnishing, available_from, owner_id, owner_name, owner_contact, created_by
    ) VALUES ('Fixture', '2BHK', 15000, 0, 'Unfurnished', current_date,
      '10000000-1000-0000-0000-000000000001', 'Other account owner', '9123456799', auth.uid());
    RAISE EXCEPTION 'Cross-account owner relationship accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
END;
$$;

ROLLBACK;
