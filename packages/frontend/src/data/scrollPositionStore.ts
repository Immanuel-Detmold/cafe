// Letzte Scroll-Position pro Scroll-Bereich ("window", "admin-main", ...),
// damit ein Reload an derselben Stelle weitermacht (siehe usePersistentScroll).
// Gespeichert wird nur die Position der zuletzt gescrollten URL je Bereich.
// localStorage statt sessionStorage (Projektkonvention, vgl. orderTrackingStore.ts);
// Einträge älter als MAX_AGE_MS werden ignoriert.

const STORAGE_KEY = 'cafe-scroll-positions'
const MAX_AGE_MS = 60 * 60 * 1000

type Entry = { path: string; y: number; ts: number }
type Store = Record<string, Entry | undefined>

const read = (): Store => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? (parsed as Store) : {}
  } catch {
    return {}
  }
}

export const getScrollPosition = (
  scrollerId: string,
  path: string,
): number | null => {
  const entry = read()[scrollerId]
  if (!entry || entry.path !== path || typeof entry.y !== 'number') return null
  if (Date.now() - entry.ts > MAX_AGE_MS) return null
  return entry.y
}

export const setScrollPosition = (
  scrollerId: string,
  path: string,
  y: number,
): void => {
  try {
    const store = read()
    store[scrollerId] = { path, y: Math.round(y), ts: Date.now() }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    /* ignore */
  }
}
