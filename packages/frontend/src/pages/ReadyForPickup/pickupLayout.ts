import type { Json } from '@/services/supabase.types'

/** /screen cards: fixed size, height = width × CARD_RATIO, all equal. */
export const CARD_RATIO = 0.9
/** Below this card width the item lines get too small to read: hide them. */
export const MIN_ITEMS_CARD_WIDTH = 230

export type CardFit = {
  /** card width in px (all cards share it) */
  cardWidth: number
  /** cardWidth / baseWidth (1 = comfortable default size) */
  scale: number
  cols: number
  rows: number
}

/**
 * Largest card size (≤ baseWidth) at which `count` equal cards fit into the
 * available area. Cards keep their comfortable base size and only shrink once
 * they no longer fit.
 */
export const fitCards = ({
  count,
  width,
  height,
  baseWidth,
  gap,
}: {
  count: number
  width: number
  height: number
  baseWidth: number
  gap: number
}): CardFit => {
  const n = Math.max(count, 1)
  let fit: CardFit | null = null
  for (let scale = 1; scale >= 0.2; scale -= 0.01) {
    const w = baseWidth * scale
    const cols = Math.max(1, Math.floor((width + gap) / (w + gap)))
    const rows = Math.ceil(n / cols)
    fit = { cardWidth: Math.floor(w), scale, cols, rows }
    if (w <= width && rows * w * CARD_RATIO + (rows - 1) * gap <= height) {
      return fit
    }
  }
  return fit as CardFit
}

/** Reads `name` from an OrderItems.option JSON value, if present. */
export const getOptionName = (option: Json | null): string | null => {
  if (option && typeof option === 'object' && !Array.isArray(option)) {
    const name = option.name
    return typeof name === 'string' && name.trim() !== '' ? name : null
  }
  return null
}
