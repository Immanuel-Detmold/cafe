export const centsToEuro = (priceInCent: number) => {
  const value = (priceInCent / 100).toFixed(2).toString().replace('.', ',')
  return value
}

export const EuroToCents = (priceInEuro: string | number): number => {
  const value = priceInEuro.toString().replace(',', '').replace('.', '')

  return parseInt(value)
}

/**
 * Parses a price input ("x,yy" from the price fields) to integer cents.
 * Returns null for an empty or invalid input instead of NaN, so callers can
 * block saving rather than silently storing NaN or assuming 0.
 */
export const parsePriceInputToCents = (input: string): number | null => {
  if (input.trim() === '') return null
  const cents = EuroToCents(input.trim())
  return Number.isFinite(cents) && cents >= 0 ? cents : null
}

export function stringToFloatWithTwoDecimals(input: string) {
  const normalizedInput = input.replace(',', '.')
  const floatValue = parseFloat(normalizedInput)
  if (isNaN(floatValue)) {
    return null
  }
  return floatValue.toFixed(2).replace('.', ',')
}
