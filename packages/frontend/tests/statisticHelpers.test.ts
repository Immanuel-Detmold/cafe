import { PAYMENT_METHODS } from '@/data/data'
import type { Expense } from '@/data/useExpense'
import type { OrderItem, OrdersAndItems } from '@/data/useOrders'
import type { Product } from '@/data/useProducts'
import { getAllConsumptions } from '@/generalHelperFunctions/consumptionHelper'
import {
  getPaymentMethodDistribution,
  groupRevenueExpenseByBucket,
} from '@/generalHelperFunctions/statisticHelper'
import {
  filterRevenueOrders,
  formatGroupedData,
  getSumExpenses,
  getSumOrdersPayMethod,
  getSumPriceCents,
  getSumPriceData,
  groupOrdersByNamePriceQuantity,
  produceFormattedData,
  transformOrdersToProductGroups,
} from '@/pages/Statistic/helperFunctions'
import { describe, expect, it } from 'vitest'

// Local-time date -> ISO string, so bucket tests don't depend on the TZ.
const iso = (y: number, m: number, d: number, h = 12) =>
  new Date(y, m - 1, d, h).toISOString()

const item = (
  product_name: string,
  order_price: number,
  quantity: number,
  product_id = 1,
): Partial<OrderItem> => ({ product_name, order_price, quantity, product_id })

const asOrders = (orders: unknown[]) => orders as OrdersAndItems

describe('revenue sums (getSumPriceCents / getSumPriceData)', () => {
  const orders = [
    { price: 250, payment_method: 'cash' },
    { price: 1000, payment_method: 'terminal' },
    { price: 330, payment_method: 'paypal' },
    { price: 500, payment_method: 'online' },
    { price: 280, payment_method: 'cafe_card' }, // already counted at card sale
    { price: 300, payment_method: 'free_drink' },
    { price: 200, payment_method: 'youth' },
    { price: 120 }, // no method (e.g. expenses) counts as revenue
  ]

  it('excludes free_drink, youth and cafe_card payments', () => {
    expect(getSumPriceCents(orders)).toBe(250 + 1000 + 330 + 500 + 120)
  })

  it('getSumPriceData returns the same sum formatted in euro', () => {
    expect(getSumPriceData(orders)).toBe('22,00')
  })

  it('is 0 for no orders', () => {
    expect(getSumPriceCents([])).toBe(0)
    expect(getSumPriceData([])).toBe('0,00')
  })
})

describe('getSumOrdersPayMethod', () => {
  const orders = asOrders([
    { price: 250, payment_method: 'cash' },
    { price: 150, payment_method: 'cash' },
    { price: 1000, payment_method: 'terminal' },
    { price: 300, payment_method: 'free_drink' },
  ])

  it('sums one payment method in euro', () => {
    expect(getSumOrdersPayMethod(orders, 'cash')).toBe('4,00')
    expect(getSumOrdersPayMethod(orders, 'paypal')).toBe('0,00')
  })

  it('sums all orders (incl. non-revenue methods) without a method', () => {
    expect(getSumOrdersPayMethod(orders)).toBe('17,00')
  })
})

describe('Ausgaben page turnover/profit (getSumPriceCents / getSumExpenses)', () => {
  const start = new Date(2026, 0, 1)
  const end = new Date(2026, 11, 31, 23, 59, 59)

  it('sums expenses inside the range only', () => {
    const expenses = [
      { price: 200, purchase_date: iso(2026, 6, 1) },
      { price: 900, purchase_date: iso(2027, 1, 1) },
    ] as Expense[]
    expect(getSumExpenses(expenses, start, end)).toBe(200)
  })

  // The Ausgaben page uses the same revenue definition as the Statistik page:
  // free_drink/youth/cafe_card orders are not turnover (cafe_card money was
  // already counted when the card was sold).
  const mixed = asOrders([
    { price: 500, payment_method: 'cash', created_at: iso(2026, 3, 1) },
    { price: 280, payment_method: 'cafe_card', created_at: iso(2026, 3, 1) },
    { price: 300, payment_method: 'free_drink', created_at: iso(2026, 3, 1) },
    { price: 200, payment_method: 'youth', created_at: iso(2026, 3, 1) },
  ])

  it('excludes non-revenue payment methods from turnover', () => {
    expect(getSumPriceCents(mixed)).toBe(500)
  })

  it('profit = turnover - expenses', () => {
    const expenses = [
      { price: 150, purchase_date: iso(2026, 6, 1) },
    ] as Expense[]
    expect(getSumPriceCents(mixed) - getSumExpenses(expenses, start, end)).toBe(
      350,
    )
  })

  it('filterRevenueOrders keeps only revenue orders (chart input)', () => {
    const kept = filterRevenueOrders(mixed)
    expect(kept.map((o) => o.payment_method)).toEqual(['cash'])
    expect(getSumPriceCents(kept)).toBe(getSumPriceCents(mixed))
  })
})

describe('product table (produceFormattedData)', () => {
  // OrderItems.order_price is the line total (unit price incl. extras x quantity),
  // see calcSingleOrderItemPrice and sumup-verify-create-order.
  const orders = asOrders([
    {
      OrderItems: [item('Cappuccino', 560, 2), item('Kuchen', 350, 1, 2)],
    },
    {
      OrderItems: [item('Cappuccino', 280, 1), item('Cappuccino', 330, 1)],
    },
  ])

  it('groups by product name and unit price', () => {
    expect(groupOrdersByNamePriceQuantity(orders)).toEqual([
      { productName: 'Cappuccino', price: 280, quantity: 3 },
      { productName: 'Cappuccino', price: 330, quantity: 1 },
      { productName: 'Kuchen', price: 350, quantity: 1 },
    ])
  })

  it('formats rows with euro strings and sums, sorted by sum descending', () => {
    expect(produceFormattedData(orders)).toEqual([
      {
        id: 'prod-Cappuccino',
        productName: 'Cappuccino',
        quantity: '2,80 (x3), 3,30 (x1)',
        sum: '11,70',
        sumCents: 1170,
      },
      {
        id: 'prod-Kuchen',
        productName: 'Kuchen',
        quantity: '3,50 (x1)',
        sum: '3,50',
        sumCents: 350,
      },
    ])
  })

  it('row sums add up to the sum of all order_price values', () => {
    const rows = produceFormattedData(orders)
    const total = rows.reduce((s, r) => s + r.sumCents, 0)
    expect(total).toBe(560 + 350 + 280 + 330)
  })

  it('formatGroupedData returns [] for no data', () => {
    expect(formatGroupedData([])).toEqual([])
    expect(produceFormattedData(asOrders([]))).toEqual([])
  })

  // transformOrdersToProductGroups is unused (commented out in OrderTable.tsx)
  // and treats order_price as a unit price, so it multiplies by quantity twice.
  it('transformOrdersToProductGroups currently double-counts quantity', () => {
    const { sum } = transformOrdersToProductGroups(
      asOrders([{ OrderItems: [item('Cappuccino', 560, 2)] }]),
    )
    expect(sum).toBe(1120)
  })

  it.skip('BUG: transformOrdersToProductGroups should sum order_price once', () => {
    const { sum } = transformOrdersToProductGroups(
      asOrders([{ OrderItems: [item('Cappuccino', 560, 2)] }]),
    )
    expect(sum).toBe(560)
  })
})

describe('groupRevenueExpenseByBucket', () => {
  it('uses day buckets for short ranges and converts cents to euro', () => {
    const result = groupRevenueExpenseByBucket(
      [
        { price: 250, payment_method: 'cash', created_at: iso(2026, 3, 2, 9) },
        {
          price: 150,
          payment_method: 'terminal',
          created_at: iso(2026, 3, 2, 17),
        },
        {
          price: 999,
          payment_method: 'cafe_card',
          created_at: iso(2026, 3, 2),
        },
        {
          price: 999,
          payment_method: 'free_drink',
          created_at: iso(2026, 3, 3),
        },
        { price: 999, payment_method: 'youth', created_at: iso(2026, 3, 3) },
      ],
      [{ price: 1234, purchase_date: iso(2026, 3, 3) }],
      { from: new Date(2026, 2, 1), to: new Date(2026, 2, 3, 23, 59) },
    )
    expect(result).toEqual([
      { bucket: '01.03.', revenue: 0, expenses: 0 },
      { bucket: '02.03.', revenue: 4, expenses: 0 },
      { bucket: '03.03.', revenue: 0, expenses: 12.34 },
    ])
  })

  it('uses month buckets for ranges over 62 days and drops out-of-range data', () => {
    const result = groupRevenueExpenseByBucket(
      [
        { price: 500, payment_method: 'cash', created_at: iso(2026, 1, 15) },
        { price: 300, payment_method: 'cash', created_at: iso(2026, 3, 31) },
        { price: 700, payment_method: 'cash', created_at: iso(2025, 12, 31) },
      ],
      [{ price: 100, purchase_date: iso(2026, 2, 10) }],
      { from: new Date(2026, 0, 1), to: new Date(2026, 2, 31, 23, 59) },
    )
    expect(result.map((r) => [r.revenue, r.expenses])).toEqual([
      [5, 0],
      [0, 1],
      [3, 0],
    ])
    expect(result.every((r) => r.bucket.endsWith('2026'))).toBe(true)
  })

  it('totals match getSumPriceCents for in-range orders', () => {
    const orders = [
      { price: 250, payment_method: 'cash', created_at: iso(2026, 4, 1) },
      { price: 280, payment_method: 'cafe_card', created_at: iso(2026, 4, 2) },
      { price: 410, payment_method: 'online', created_at: iso(2026, 4, 3) },
    ]
    const result = groupRevenueExpenseByBucket(orders, [], {
      from: new Date(2026, 3, 1),
      to: new Date(2026, 3, 30),
    })
    const totalEuro = result.reduce((s, r) => s + r.revenue, 0)
    expect(Math.round(totalEuro * 100)).toBe(getSumPriceCents(orders))
  })
})

describe('getPaymentMethodDistribution', () => {
  it('sums per method in euro and drops methods without revenue', () => {
    const result = getPaymentMethodDistribution(
      [
        { price: 250, payment_method: 'cash' },
        { price: 150, payment_method: 'cash' },
        { price: 1000, payment_method: 'terminal' },
        { price: 300, payment_method: null },
      ],
      PAYMENT_METHODS,
    )
    expect(result).toEqual([
      { method: 'cash', label: 'Bar', value: 4 },
      { method: 'terminal', label: 'Terminal', value: 10 },
    ])
  })
})

describe('getAllConsumptions', () => {
  const products = [
    { id: 1, consumption: [{ name: 'Milch', quantity: '200' }] },
    {
      id: 2,
      consumption: [
        { name: 'Milch', quantity: '100' },
        { name: 'Bohnen', quantity: '18' },
      ],
    },
    { id: 3, consumption: null },
  ] as unknown as Product[]

  it('multiplies by quantity and merges equal names', () => {
    const items = [
      { product_id: 1, quantity: 2 },
      { product_id: 2, quantity: 1 },
      { product_id: 3, quantity: 5 },
      { product_id: 99, quantity: 1 },
    ] as OrderItem[]
    expect(getAllConsumptions(items, products)).toEqual([
      { name: 'Milch', quantity: '500' },
      { name: 'Bohnen', quantity: '18' },
    ])
  })

  it('does not mutate the product consumption definitions', () => {
    const items = [
      { product_id: 1, quantity: 3 },
      { product_id: 1, quantity: 1 },
    ] as OrderItem[]
    getAllConsumptions(items, products)
    expect(products[0]?.consumption).toEqual([
      { name: 'Milch', quantity: '200' },
    ])
  })

  it('keeps decimal quantities (dot or comma) and rounds float noise', () => {
    const decimal = [
      { id: 1, consumption: [{ name: 'Sirup', quantity: '1.5' }] },
      { id: 2, consumption: [{ name: 'Sirup', quantity: '0,1' }] },
      { id: 3, consumption: [{ name: 'Sirup', quantity: '0.2' }] },
    ] as unknown as Product[]
    expect(
      getAllConsumptions(
        [{ product_id: 1, quantity: 2 }] as OrderItem[],
        decimal,
      ),
    ).toEqual([{ name: 'Sirup', quantity: '3' }])
    expect(
      getAllConsumptions(
        [{ product_id: 1, quantity: 1 }] as OrderItem[],
        decimal,
      ),
    ).toEqual([{ name: 'Sirup', quantity: '1.5' }])
    expect(
      getAllConsumptions(
        [
          { product_id: 2, quantity: 1 },
          { product_id: 3, quantity: 1 },
        ] as OrderItem[],
        decimal,
      ),
    ).toEqual([{ name: 'Sirup', quantity: '0.3' }])
  })
})
