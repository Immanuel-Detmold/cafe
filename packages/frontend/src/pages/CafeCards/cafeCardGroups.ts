import type { CafeCard } from '@/data/useCafeCard'

export type CafeCardGroup = {
  key: string
  cards: CafeCard[]
  total: number // in cents
}

/**
 * Group cards bought together: by `purchase_group_id`, or for legacy cards
 * without one by the creation timestamp truncated to the second. Groups keep
 * the order in which they first appear in `cards`.
 */
export const groupCafeCardsByPurchase = (
  cards: CafeCard[] | undefined,
): CafeCardGroup[] => {
  if (!cards) return []
  const map = new Map<string, CafeCard[]>()
  for (const card of cards) {
    const key = card.purchase_group_id ?? card.created_at.substring(0, 19)
    const existing = map.get(key)
    if (existing) {
      existing.push(card)
    } else {
      map.set(key, [card])
    }
  }
  return Array.from(map, ([key, group]) => ({
    key,
    cards: group,
    total: group.reduce((sum, c) => sum + c.price, 0),
  }))
}
