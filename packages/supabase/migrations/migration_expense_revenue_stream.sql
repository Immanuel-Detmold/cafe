-- Migration: link an expense to an Umsatzgruppe (RevenueStreams), so the Ausgaben
-- page can show expenses and profit per group.
-- NULL = "Alle Gruppen" (expense not tied to one group; all existing rows stay NULL).
-- ON DELETE SET NULL: if a group is hard-deleted, its expenses fall back to "Alle Gruppen"
-- (the app normally only soft-deletes groups via RevenueStreams.active = false).
-- Same column type/reference as Orders.revenue_stream_id.
-- RLS on "Expense" is row-based, so the existing policies cover the new column as-is.
-- Idempotent: safe to re-run via the Supabase Management API (see docs/SUPABASE.md).

ALTER TABLE public."Expense"
ADD COLUMN IF NOT EXISTS revenue_stream_id bigint
  REFERENCES public."RevenueStreams"(id) ON DELETE SET NULL;

-- Index the FK: used by the per-group filter and by ON DELETE SET NULL.
CREATE INDEX IF NOT EXISTS "Expense_revenue_stream_id_idx"
  ON public."Expense" (revenue_stream_id);
