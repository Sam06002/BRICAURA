-- Keep existing records intact. Refuse to install if legacy links require review.
BEGIN;

LOCK TABLE public.owners, public.properties IN SHARE ROW EXCLUSIVE MODE;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.properties p
    JOIN public.owners o ON o.id = p.owner_id
    WHERE p.created_by <> o.created_by
  ) THEN
    RAISE EXCEPTION 'Review properties linked to an owner in a different account before applying this migration';
  END IF;
END;
$$;

ALTER TABLE public.owners
  ADD CONSTRAINT owners_id_created_by_key UNIQUE (id, created_by);

ALTER TABLE public.properties
  ADD CONSTRAINT properties_owner_same_account_fk
  FOREIGN KEY (owner_id, created_by)
  REFERENCES public.owners (id, created_by)
  ON DELETE SET NULL (owner_id);

CREATE FUNCTION public.owner_phone_key(phone text)
RETURNS text
LANGUAGE sql
IMMUTABLE STRICT
SET search_path = ''
AS $$
  SELECT coalesce(nullif(pg_catalog.regexp_replace(phone, '[^0-9]', '', 'g'), ''), pg_catalog.lower(pg_catalog.btrim(phone)));
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.owners
    GROUP BY created_by, public.owner_phone_key(phone)
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Review duplicate owner phones before applying this migration';
  END IF;
END;
$$;

CREATE UNIQUE INDEX owners_account_phone_key
  ON public.owners (created_by, public.owner_phone_key(phone));

CREATE FUNCTION public.resolve_property_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  linked_owner public.owners%ROWTYPE;
BEGIN
  IF NEW.owner_id IS NULL THEN
    IF TG_OP = 'UPDATE' AND NEW.owner_name IS NOT DISTINCT FROM OLD.owner_name
        AND NEW.owner_contact IS NOT DISTINCT FROM OLD.owner_contact THEN
      RETURN NEW;
    END IF;

    INSERT INTO public.owners (created_by, name, phone)
    VALUES (NEW.created_by, NEW.owner_name, NEW.owner_contact)
    ON CONFLICT (created_by, public.owner_phone_key(phone)) DO NOTHING
    RETURNING * INTO linked_owner;

    IF NOT FOUND THEN
      SELECT * INTO STRICT linked_owner
      FROM public.owners
      WHERE created_by = NEW.created_by
        AND public.owner_phone_key(phone) = public.owner_phone_key(NEW.owner_contact);
    END IF;
  ELSE
    SELECT * INTO linked_owner
    FROM public.owners
    WHERE id = NEW.owner_id AND created_by = NEW.created_by;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Select an owner from this account' USING ERRCODE = '23503';
    END IF;
  END IF;

  NEW.owner_id := linked_owner.id;
  NEW.owner_name := linked_owner.name;
  NEW.owner_contact := linked_owner.phone;
  RETURN NEW;
END;
$$;

CREATE TRIGGER properties_resolve_owner
BEFORE INSERT OR UPDATE OF owner_id, owner_name, owner_contact ON public.properties
FOR EACH ROW EXECUTE FUNCTION public.resolve_property_owner();

CREATE FUNCTION public.sync_linked_owner_contact()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.properties
  SET owner_name = NEW.name, owner_contact = NEW.phone
  WHERE owner_id = NEW.id AND created_by = NEW.created_by;
  RETURN NEW;
END;
$$;

CREATE TRIGGER owners_sync_linked_contact
AFTER UPDATE OF name, phone ON public.owners
FOR EACH ROW
WHEN (OLD.name IS DISTINCT FROM NEW.name OR OLD.phone IS DISTINCT FROM NEW.phone)
EXECUTE FUNCTION public.sync_linked_owner_contact();

COMMIT;
