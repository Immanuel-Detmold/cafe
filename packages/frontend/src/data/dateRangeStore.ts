// Geräte-lokaler Zeitraum-Filter pro Seite (z. B. Ausgaben), damit die Auswahl
// nach einem Reload erhalten bleibt. Jede Seite nutzt ihren eigenen Schlüssel.

export type StoredDateRange = {
  granularity: 'day' | 'week' | 'month' | 'year' | 'custom'
  from: Date
  to: Date
}

const GRANULARITIES = ['day', 'week', 'month', 'year', 'custom']

const storageKey = (page: string) => `cafe-date-range-${page}`

export const getStoredDateRange = (page: string): StoredDateRange | null => {
  try {
    const raw = localStorage.getItem(storageKey(page))
    if (!raw) return null
    const parsed = JSON.parse(raw) as {
      granularity?: string
      from?: string
      to?: string
    }
    const from = new Date(parsed.from ?? '')
    const to = new Date(parsed.to ?? '')
    if (
      !GRANULARITIES.includes(parsed.granularity ?? '') ||
      Number.isNaN(from.getTime()) ||
      Number.isNaN(to.getTime()) ||
      from > to
    ) {
      return null
    }
    return {
      granularity: parsed.granularity as StoredDateRange['granularity'],
      from,
      to,
    }
  } catch {
    return null
  }
}

export const setStoredDateRange = (
  page: string,
  value: StoredDateRange,
): void => {
  try {
    localStorage.setItem(
      storageKey(page),
      JSON.stringify({
        granularity: value.granularity,
        from: value.from.toISOString(),
        to: value.to.toISOString(),
      }),
    )
  } catch {
    /* ignore */
  }
}
