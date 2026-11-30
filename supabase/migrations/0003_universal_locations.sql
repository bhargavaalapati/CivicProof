-- supabase/migrations/0003_universal_locations.sql
-- Unlocks CivicProof from single-ward lock to universal street & city support

ALTER TABLE public.reports
  DROP CONSTRAINT IF EXISTS reports_locality_id_check,
  DROP CONSTRAINT IF EXISTS reports_lat_check,
  DROP CONSTRAINT IF EXISTS reports_lng_check;

ALTER TABLE public.reports
  ADD CONSTRAINT reports_lat_global_check CHECK (lat BETWEEN -90 AND 90),
  ADD CONSTRAINT reports_lng_global_check CHECK (lng BETWEEN -180 AND 180);

ALTER TABLE public.reports
  ALTER COLUMN locality_id SET DEFAULT 'universal';

ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS city TEXT NOT NULL DEFAULT 'Visakhapatnam',
  ADD COLUMN IF NOT EXISTS area_or_ward TEXT NOT NULL DEFAULT 'GVMC Ward 18 – MVP Colony',
  ADD COLUMN IF NOT EXISTS street_address TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS authority_name TEXT NOT NULL DEFAULT 'Greater Visakhapatnam Municipal Corporation (GVMC)',
  ADD COLUMN IF NOT EXISTS authority_source_url TEXT NOT NULL DEFAULT 'https://www.gvmc.gov.in';

CREATE INDEX IF NOT EXISTS idx_reports_city_area ON public.reports(city, area_or_ward);