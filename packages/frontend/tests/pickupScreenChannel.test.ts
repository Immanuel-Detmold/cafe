import { parsePickupCall } from '@/data/pickupScreenChannel'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/services/supabase', () => ({ supabase: {} }))

describe('parsePickupCall', () => {
  it('accepts short order numbers only (public channel)', () => {
    expect(parsePickupCall({ orderNumber: '42' })).toBe('42')
    expect(parsePickupCall({ orderNumber: 7 })).toBe('7')
    expect(parsePickupCall({ orderNumber: ' 12 ' })).toBe('12')
    expect(parsePickupCall({ orderNumber: 'Hallo' })).toBeNull()
    expect(parsePickupCall({ orderNumber: '12345' })).toBeNull()
    expect(parsePickupCall({})).toBeNull()
    expect(parsePickupCall(null)).toBeNull()
  })
})
