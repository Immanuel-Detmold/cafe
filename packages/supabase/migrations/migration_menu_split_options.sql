-- Migration: per-product switch to show every product option as its own entry on the menu card
-- Each option (Products.options JSON) can carry an optional "image" URL (one of Products.images);
-- that needs no schema change, only this flag does.
-- Idempotent: safe to re-run via the Supabase Management API (see docs/SUPABASE.md).

ALTER TABLE public."Products"
ADD COLUMN IF NOT EXISTS menu_split_options boolean NOT NULL DEFAULT false;
