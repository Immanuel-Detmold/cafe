import {
  CARD_RATIO,
  fitCards,
  getOptionName,
} from '@/pages/ReadyForPickup/pickupLayout'
import { describe, expect, it } from 'vitest'

const area = { width: 1430, height: 890, baseWidth: 403, gap: 23 }

describe('fitCards', () => {
  it('keeps the comfortable base size while the cards fit', () => {
    for (const count of [1, 3, 5, 6]) {
      expect(fitCards({ ...area, count })).toMatchObject({
        scale: 1,
        cardWidth: 403,
      })
    }
  })

  it('shrinks only when the cards no longer fit, and then they fit', () => {
    for (const count of [7, 12, 20, 30]) {
      const fit = fitCards({ ...area, count })
      expect(fit.scale).toBeLessThan(1)
      expect(fit.cols * fit.rows).toBeGreaterThanOrEqual(count)
      const usedHeight =
        fit.rows * fit.cardWidth * CARD_RATIO + (fit.rows - 1) * area.gap
      expect(usedHeight).toBeLessThanOrEqual(area.height)
      expect(fit.cols * fit.cardWidth).toBeLessThanOrEqual(area.width)
    }
  })

  it('never makes a card wider than the area', () => {
    const fit = fitCards({ ...area, width: 300, count: 1 })
    expect(fit.cardWidth).toBeLessThanOrEqual(300)
  })
})

describe('getOptionName', () => {
  it('reads the option name from JSON', () => {
    expect(getOptionName({ id: 1, name: 'Kirsche' })).toBe('Kirsche')
    expect(getOptionName(null)).toBeNull()
    expect(getOptionName({ name: '  ' })).toBeNull()
    expect(getOptionName(['x'])).toBeNull()
  })
})
