import {
  filterExpensesByStream,
  getExpenseSumsByStream,
} from '@/generalHelperFunctions/expenseStreamFilter'
import { describe, expect, it } from 'vitest'

const expenses = [
  { id: 1, price: 1000, revenue_stream_id: 1 },
  { id: 2, price: 500, revenue_stream_id: 2 },
  { id: 3, price: 300, revenue_stream_id: null }, // "Alle Gruppen"
  { id: 4, price: 200, revenue_stream_id: 1 },
]

describe('expenses per Umsatzgruppe', () => {
  it('"Alle Gruppen" selected: all expenses count', () => {
    expect(filterExpensesByStream(expenses).map((e) => e.id)).toEqual([
      1, 2, 3, 4,
    ])
    expect(getExpenseSumsByStream(expenses)).toEqual({
      countedCents: 2000,
      unassignedCents: 0,
    })
  })

  it('group selected: only that group counts, NULL rows reported apart', () => {
    expect(filterExpensesByStream(expenses, 1).map((e) => e.id)).toEqual([1, 4])
    expect(getExpenseSumsByStream(expenses, 1)).toEqual({
      countedCents: 1200,
      unassignedCents: 300,
    })
    expect(getExpenseSumsByStream(expenses, 2)).toEqual({
      countedCents: 500,
      unassignedCents: 300,
    })
  })

  it('group without expenses sums to 0', () => {
    expect(filterExpensesByStream(expenses, 9)).toEqual([])
    expect(getExpenseSumsByStream(expenses, 9).countedCents).toBe(0)
    expect(getExpenseSumsByStream([], 1)).toEqual({
      countedCents: 0,
      unassignedCents: 0,
    })
  })
})
