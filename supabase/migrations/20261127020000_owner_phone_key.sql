BEGIN;

-- Rebuild the expression index in the same transaction so existing keys cannot
-- disagree with the new function. A collision aborts without changing any rows.
LOCK TABLE public.owners IN ACCESS EXCLUSIVE MODE;

CREATE OR REPLACE FUNCTION public.owner_phone_key(phone text)
RETURNS text
LANGUAGE sql
IMMUTABLE STRICT
SET search_path = ''
AS $$
  WITH input AS (
    SELECT pg_catalog.btrim(phone) AS raw,
      pg_catalog.regexp_replace(phone, '[^0-9]', '', 'g') AS digits
  )
  SELECT CASE
    WHEN raw LIKE '+%' THEN coalesce(nullif(digits, ''), raw)
    WHEN digits ~ '^00[1-9][0-9]{6,14}$' THEN pg_catalog.substr(digits, 3)
    WHEN digits ~ '^0?[6-9][0-9]{9}$' THEN '91' || pg_catalog.right(digits, 10)
    ELSE coalesce(nullif(digits, ''), pg_catalog.lower(raw))
  END
  FROM input;
$$;

REINDEX INDEX public.owners_account_phone_key;

COMMIT;
