import {
  getStoredRevenueStream,
  setStoredRevenueStream,
} from '@/data/revenueStreamStore'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Minimal in-memory localStorage (tests run in the node environment)
const memoryStorage = () => {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
  }
}

describe('revenueStreamStore (per page)', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage())
  })

  it('returns null when nothing is stored', () => {
    expect(getStoredRevenueStream('register')).toBeNull()
  })

  it('starts every page from the old shared value', () => {
    localStorage.setItem('cafe-selected-revenue-stream', '3')
    expect(getStoredRevenueStream('register')).toBe(3)
    expect(getStoredRevenueStream('statistic')).toBe(3)
    expect(getStoredRevenueStream('expense')).toBe(3)
  })

  it('keeps the pages separate once set', () => {
    localStorage.setItem('cafe-selected-revenue-stream', '3')
    setStoredRevenueStream('expense', 'all')
    setStoredRevenueStream('statistic', 5)
    expect(getStoredRevenueStream('expense')).toBe('all')
    expect(getStoredRevenueStream('statistic')).toBe(5)
    expect(getStoredRevenueStream('register')).toBe(3)
  })

  it('ignores invalid values and blocked storage', () => {
    localStorage.setItem('cafe-revenue-stream-register', 'abc')
    expect(getStoredRevenueStream('register')).toBeNull()
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    })
    expect(getStoredRevenueStream('register')).toBeNull()
    expect(() => setStoredRevenueStream('register', 1)).not.toThrow()
  })
})
