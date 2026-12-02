// Geräte-lokale Auswahl der Umsatzgruppe, getrennt pro Seite:
// 'register' = Standard-Gruppe der Kasse (NewOrder), 'statistic' und
// 'expense' = Filter der Statistik- bzw. Ausgaben-Seite. Früher teilten sich
// alle Seiten einen Wert (LEGACY_KEY); er dient nur noch als Startwert für
// Seiten, die noch keinen eigenen Wert gespeichert haben.

export type RevenueStreamPage = 'statistic' | 'expense' | 'register'

export type StoredRevenueStream = number | 'all' | null

const LEGACY_KEY = 'cafe-selected-revenue-stream'

const storageKey = (page: RevenueStreamPage) => `cafe-revenue-stream-${page}`

const parse = (raw: string | null): StoredRevenueStream => {
  if (raw === null) return null
  if (raw === 'all') return 'all'
  const parsed = Number(raw)
  return raw.trim() === '' || Number.isNaN(parsed) ? null : parsed
}

export const getStoredRevenueStream = (
  page: RevenueStreamPage,
): StoredRevenueStream => {
  try {
    const own = parse(localStorage.getItem(storageKey(page)))
    if (own !== null) return own
    return parse(localStorage.getItem(LEGACY_KEY))
  } catch {
    return null
  }
}

export const setStoredRevenueStream = (
  page: RevenueStreamPage,
  value: number | 'all',
): void => {
  try {
    localStorage.setItem(storageKey(page), String(value))
  } catch {
    /* ignore */
  }
}
