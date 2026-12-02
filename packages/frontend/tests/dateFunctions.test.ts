// import { convertUTCToYear } from '@/pages/Statistic/helperFunctions'
import {
  combineData,
  groupPriceByMonth,
} from '@/generalHelperFunctions/statisticHelper.tsx'
import { convertUTCToYear } from '@/pages/Statistic/helperFunctions'
import { describe, expect, it } from 'vitest'

// import { exampleOrderData } from './exampleOrderData.ts'

// const OrderData = orderData.slice(0, 10)
// const Expense = expenseData

describe('convertUTCToYear', () => {
  it('converts 2024-07-23 06:36:46.412224+00 to 2024', () => {
    expect(convertUTCToYear('2024-07-23 06:36:46.412224+00')).toBe('2024')
  })
  it('converts 2026-07-23 06:36:46 to 2026', () => {
    expect(convertUTCToYear('2026-07-23 06:36:46')).toBe('2026')
  })
})

describe('getGroupedMonthsPrice', () => {
  it('groups dataA (priceA) and dataB (priceB) per month, cents to euro', () => {
    const dataA = [
      { price: 100, created_at: '2023-06-15' },
      { price: 50, created_at: '2023-07-20' },
    ]
    const dataB = [
      { price: 300, purchase_date: '2023-06-25' },
      { price: 25, purchase_date: '2023-08-10' },
    ]
    // Prices come in as cents and are returned in euro
    const result = [
      { month: 'Januar', priceA: 0, priceB: 0 },
      { month: 'Februar', priceA: 0, priceB: 0 },
      { month: 'März', priceA: 0, priceB: 0 },
      { month: 'April', priceA: 0, priceB: 0 },
      { month: 'Mai', priceA: 0, priceB: 0 },
      { month: 'Juni', priceA: 1, priceB: 3 },
      { month: 'Juli', priceA: 0.5, priceB: 0 },
      { month: 'August', priceA: 0, priceB: 0.25 },
      { month: 'September', priceA: 0, priceB: 0 },
      { month: 'Oktober', priceA: 0, priceB: 0 },
      { month: 'November', priceA: 0, priceB: 0 },
      { month: 'Dezember', priceA: 0, priceB: 0 },
    ]

    expect(groupPriceByMonth(combineData(dataA, dataB))).toEqual(result)
  })
})
