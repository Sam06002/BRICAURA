BEGIN;

ALTER TABLE public.tenants
  ADD COLUMN last_contact_at timestamptz,
  ADD COLUMN visit_on date;

ALTER TABLE public.properties
  ADD COLUMN last_contact_at timestamptz,
  ADD COLUMN visit_on date;

COMMIT;
