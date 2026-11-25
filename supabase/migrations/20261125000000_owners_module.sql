-- ==============================================================================
-- Migration: Phase V1-A — Reusable Owners Module
-- Description: Creates public.owners table, links properties.owner_id,
--              and safely backfills existing property owner_name / owner_contact.
-- ==============================================================================

-- 1. Create owners table
CREATE TABLE IF NOT EXISTS public.owners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  notes TEXT,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS owners_created_by_idx ON public.owners(created_by);
CREATE INDEX IF NOT EXISTS owners_phone_idx ON public.owners(phone);
CREATE INDEX IF NOT EXISTS owners_name_idx ON public.owners(name);
CREATE INDEX IF NOT EXISTS owners_created_at_idx ON public.owners(created_at DESC);

-- Enable RLS
ALTER TABLE public.owners ENABLE ROW LEVEL SECURITY;

-- Owners RLS Policies (Users can only see and manage their own data)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'owners' AND policyname = 'Users can view their own owners'
  ) THEN
    CREATE POLICY "Users can view their own owners"
      ON public.owners FOR SELECT
      USING (auth.uid() = created_by);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'owners' AND policyname = 'Users can insert their own owners'
  ) THEN
    CREATE POLICY "Users can insert their own owners"
      ON public.owners FOR INSERT
      WITH CHECK (auth.uid() = created_by);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'owners' AND policyname = 'Users can update their own owners'
  ) THEN
    CREATE POLICY "Users can update their own owners"
      ON public.owners FOR UPDATE
      USING (auth.uid() = created_by)
      WITH CHECK (auth.uid() = created_by);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'owners' AND policyname = 'Users can delete their own owners'
  ) THEN
    CREATE POLICY "Users can delete their own owners"
      ON public.owners FOR DELETE
      USING (auth.uid() = created_by);
  END IF;
END $$;

DROP TRIGGER IF EXISTS handle_owners_updated_at ON public.owners;
CREATE TRIGGER handle_owners_updated_at
  BEFORE UPDATE ON public.owners
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 2. Add owner_id foreign key on properties
ALTER TABLE public.properties
ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES public.owners(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS properties_owner_id_idx ON public.properties(owner_id);

-- 3. Backfill owners from existing properties (idempotent, deduplicated by created_by + normalized phone)
INSERT INTO public.owners (name, phone, created_by)
SELECT DISTINCT ON (
  p.created_by,
  COALESCE(NULLIF(regexp_replace(p.owner_contact, '\D', '', 'g'), ''), p.owner_contact)
)
  p.owner_name,
  p.owner_contact,
  p.created_by
FROM public.properties p
WHERE p.owner_id IS NULL
  AND NOT EXISTS (
    SELECT 1
    FROM public.owners o
    WHERE o.created_by = p.created_by
      AND COALESCE(NULLIF(regexp_replace(o.phone, '\D', '', 'g'), ''), o.phone) =
          COALESCE(NULLIF(regexp_replace(p.owner_contact, '\D', '', 'g'), ''), p.owner_contact)
  )
ORDER BY
  p.created_by,
  COALESCE(NULLIF(regexp_replace(p.owner_contact, '\D', '', 'g'), ''), p.owner_contact),
  p.created_at ASC;

-- 4. Link existing properties to their matching owner_id
UPDATE public.properties p
SET owner_id = o.id
FROM public.owners o
WHERE p.owner_id IS NULL
  AND o.created_by = p.created_by
  AND COALESCE(NULLIF(regexp_replace(o.phone, '\D', '', 'g'), ''), o.phone) =
      COALESCE(NULLIF(regexp_replace(p.owner_contact, '\D', '', 'g'), ''), p.owner_contact);

