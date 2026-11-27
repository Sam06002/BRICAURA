BEGIN;

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES ('10000000-0000-0000-0000-000000000001', 'agent@example.test', '{}'),
       ('10000000-0000-0000-0000-000000000002', 'second-agent@example.test', '{}');

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '10000000-0000-0000-0000-000000000001';

INSERT INTO public.properties (
  location, type, rent, deposit, furnishing, available_from, owner_name, owner_contact, created_by
) VALUES
  ('Sargasan', '2BHK', 20000, 20000, 'Unfurnished', current_date, 'First Owner', '12345 67890', auth.uid()),
  ('Kudasan', '2BHK', 22000, 22000, 'Unfurnished', current_date, 'First Owner', '1234567890', auth.uid());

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

SET LOCAL request.jwt.claim.sub = '10000000-0000-0000-0000-000000000002';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.properties) THEN
    RAISE EXCEPTION 'An account could see another account’s listings';
  END IF;
END;
$$;

ROLLBACK;
