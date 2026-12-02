import { getStoredDateRange, setStoredDateRange } from '@/data/dateRangeStore'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Minimal in-memory localStorage (tests run in the node environment)
const memoryStorage = () => {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
    clear: () => map.clear(),
  }
}

describe('dateRangeStore', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage())
  })

  it('returns null when nothing is stored', () => {
    expect(getStoredDateRange('expense')).toBeNull()
  })

  it('round-trips range and granularity per page', () => {
    const from = new Date(2026, 10, 1)
    const to = new Date(2026, 10, 30, 23, 59, 59, 999)
    setStoredDateRange('expense', { granularity: 'month', from, to })
    expect(getStoredDateRange('expense')).toEqual({
      granularity: 'month',
      from,
      to,
    })
    expect(getStoredDateRange('statistic')).toBeNull()
  })

  it('ignores broken or invalid values', () => {
    localStorage.setItem('cafe-date-range-expense', '{not json')
    expect(getStoredDateRange('expense')).toBeNull()
    localStorage.setItem(
      'cafe-date-range-expense',
      JSON.stringify({
        granularity: 'decade',
        from: '2026-01-01',
        to: '2026-02-01',
      }),
    )
    expect(getStoredDateRange('expense')).toBeNull()
    localStorage.setItem(
      'cafe-date-range-expense',
      JSON.stringify({
        granularity: 'custom',
        from: '2026-02-01',
        to: '2026-01-01',
      }),
    )
    expect(getStoredDateRange('expense')).toBeNull()
  })

  it('does not throw when localStorage is unavailable', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    })
    expect(getStoredDateRange('expense')).toBeNull()
    expect(() =>
      setStoredDateRange('expense', {
        granularity: 'year',
        from: new Date(),
        to: new Date(),
      }),
    ).not.toThrow()
  })
})
