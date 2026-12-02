import {
  EuroToCents,
  centsToEuro,
  parsePriceInputToCents,
  stringToFloatWithTwoDecimals,
} from '@/generalHelperFunctions/currencyHelperFunction'
import { onPriceChange } from '@/generalHelperFunctions/inputHelper'
import { describe, expect, it } from 'vitest'

describe('centsToEuro', () => {
  it('formats cents as German euro string with two decimals', () => {
    expect(centsToEuro(0)).toBe('0,00')
    expect(centsToEuro(5)).toBe('0,05')
    expect(centsToEuro(50)).toBe('0,50')
    expect(centsToEuro(250)).toBe('2,50')
    expect(centsToEuro(1000)).toBe('10,00')
  })

  it('has no thousands separator', () => {
    expect(centsToEuro(123456)).toBe('1234,56')
  })

  it('keeps the sign for negative amounts (e.g. a loss)', () => {
    expect(centsToEuro(-150)).toBe('-1,50')
  })
})

describe('EuroToCents', () => {
  it('parses the "x,yy" strings produced by the price inputs', () => {
    expect(EuroToCents('2,50')).toBe(250)
    expect(EuroToCents('0,05')).toBe(5)
    expect(EuroToCents('10,00')).toBe(1000)
    expect(EuroToCents('12.34')).toBe(1234)
  })

  it('round-trips with centsToEuro for integer cents', () => {
    for (const cents of [0, 1, 9, 10, 99, 100, 250, 1999, 123456, -50]) {
      expect(EuroToCents(centsToEuro(cents))).toBe(cents)
    }
  })

  // Gotcha, not a bug for current callers (inputs always go through
  // onPriceChange / centsToEuro, so they always carry two decimals):
  // EuroToCents just strips the separator, it does not scale by 100.
  it('only works with exactly two decimals (strips the separator)', () => {
    expect(EuroToCents('2')).toBe(2) // not 200
    expect(EuroToCents('2,5')).toBe(25) // not 250
    expect(EuroToCents(2.5)).toBe(25) // not 250
    expect(EuroToCents(',5')).toBe(5) // onPriceChange('5') -> ',5' -> 5 cents
  })

  // An empty string gives NaN. NewOrder (custom price switched on but left
  // empty) can pass ''. CreateProductV2 uses parsePriceInputToCents instead.
  it('returns NaN for an empty string', () => {
    expect(EuroToCents('')).toBeNaN()
  })
})

describe('parsePriceInputToCents', () => {
  it('parses price inputs to integer cents', () => {
    expect(parsePriceInputToCents('2,50')).toBe(250)
    expect(parsePriceInputToCents('0,00')).toBe(0)
    expect(parsePriceInputToCents(',5')).toBe(5)
    expect(parsePriceInputToCents(' 1,20 ')).toBe(120)
  })

  it('returns null (never NaN or 0) for empty or invalid input', () => {
    expect(parsePriceInputToCents('')).toBeNull()
    expect(parsePriceInputToCents('   ')).toBeNull()
    expect(parsePriceInputToCents(',')).toBeNull()
    expect(parsePriceInputToCents('abc')).toBeNull()
  })
})

describe('stringToFloatWithTwoDecimals', () => {
  it('normalizes to two decimals with a comma', () => {
    expect(stringToFloatWithTwoDecimals('2,5')).toBe('2,50')
    expect(stringToFloatWithTwoDecimals('2.5')).toBe('2,50')
    expect(stringToFloatWithTwoDecimals('3')).toBe('3,00')
  })

  it('returns null for non-numbers', () => {
    expect(stringToFloatWithTwoDecimals('abc')).toBeNull()
    expect(stringToFloatWithTwoDecimals('')).toBeNull()
  })
})

describe('onPriceChange (cash-register style input)', () => {
  it('treats the last two digits as cents', () => {
    expect(onPriceChange('200')).toBe('2,00')
    expect(onPriceChange('2000')).toBe('20,00')
    expect(onPriceChange('20000')).toBe('200,00')
  })

  it('re-formats an already formatted value after another keystroke', () => {
    expect(onPriceChange('2,005')).toBe('20,05')
    // Below 1 € there is no leading zero (display quirk, value is still right)
    expect(onPriceChange('2,0')).toBe(',20')
    expect(EuroToCents(',20')).toBe(20)
  })

  it('drops non-digits and clears an empty input', () => {
    expect(onPriceChange('1a2b3')).toBe('1,23')
    expect(onPriceChange('')).toBe('')
    expect(onPriceChange('abc')).toBe('')
  })

  it('produces values EuroToCents reads back as the typed cents', () => {
    expect(EuroToCents(onPriceChange('5'))).toBe(5)
    expect(EuroToCents(onPriceChange('250'))).toBe(250)
    expect(EuroToCents(onPriceChange('12345'))).toBe(12345)
  })
})
