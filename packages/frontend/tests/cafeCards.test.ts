import {
  type CafeCard,
  buildCafeCardInsertsFromOrderItems,
} from '@/data/useCafeCard'
import type { OrderItem, OrdersAndItems } from '@/data/useOrders'
import type { Product } from '@/data/useProducts'
import { groupCafeCardsByPurchase } from '@/pages/CafeCards/cafeCardGroups'
import {
  formatCafeCardGroups,
  getSumCafeCards,
  getSumCafeCardsGrouped,
  getSumCafeCardsOrders,
} from '@/pages/Statistic/helperFunctions'
import { describe, expect, it, vi } from 'vitest'

// useCafeCard.tsx imports the app's queryClient and the Supabase client;
// the pure builder under test needs neither.
vi.mock('@/App', () => ({ queryClient: {} }))
vi.mock('@/services/supabase', () => ({ supabase: {} }))

const product = (overrides: Partial<Product>): Product =>
  ({
    id: 1,
    name: 'Produkt',
    price: 300,
    is_cafe_card: false,
    options: [],
    extras: [],
    ...overrides,
  }) as Product

const orderItem = (overrides: Partial<OrderItem>): OrderItem => ({
  comment: null,
  created_at: '2026-01-01T10:00:00Z',
  extras: [],
  finished: true,
  id: 1,
  option: null,
  order_id: 7,
  order_price: 0,
  product_id: 1,
  product_name: 'Produkt',
  quantity: 1,
  ...overrides,
})

const card = (overrides: Partial<CafeCard>): CafeCard => ({
  created_at: '2026-01-01T10:00:00.123+00:00',
  id: 1,
  order_id: null,
  price: 1000,
  purchase_group_id: null,
  user_id: null,
  ...overrides,
})

describe('buildCafeCardInsertsFromOrderItems', () => {
  const products = [
    product({ id: 1, name: 'Café-Karte 10€', price: 1000, is_cafe_card: true }),
    product({ id: 2, name: 'Cappuccino', price: 280 }),
    product({ id: 3, name: 'Café-Karte', price: 500, is_cafe_card: true }),
  ]

  it('creates one card per unit with the product price and order id', () => {
    const inserts = buildCafeCardInsertsFromOrderItems(
      [orderItem({ product_id: 1, quantity: 3 })],
      products,
      42,
    )
    expect(inserts).toEqual([
      { price: 1000, order_id: 42 },
      { price: 1000, order_id: 42 },
      { price: 1000, order_id: 42 },
    ])
  })

  it('ignores products that are not cafe cards and unknown products', () => {
    const inserts = buildCafeCardInsertsFromOrderItems(
      [
        orderItem({ product_id: 2, quantity: 2 }),
        orderItem({ product_id: 99 }),
      ],
      products,
      42,
    )
    expect(inserts).toEqual([])
  })

  it('uses the option price (stored as a cents string) over the base price', () => {
    const inserts = buildCafeCardInsertsFromOrderItems(
      [
        orderItem({
          product_id: 3,
          quantity: 2,
          option: { id: 'o1', name: '20 €', price: '2000' },
        }),
      ],
      products,
      5,
    )
    expect(inserts).toEqual([
      { price: 2000, order_id: 5 },
      { price: 2000, order_id: 5 },
    ])
  })

  it('does not add extras to the card face value', () => {
    const inserts = buildCafeCardInsertsFromOrderItems(
      [
        orderItem({
          product_id: 1,
          extras: [{ id: 'e1', name: 'Geschenkbox', price: '150' }],
        }),
      ],
      products,
      1,
    )
    expect(inserts).toEqual([{ price: 1000, order_id: 1 }])
  })

  it('creates nothing for quantity 0', () => {
    expect(
      buildCafeCardInsertsFromOrderItems(
        [orderItem({ product_id: 1, quantity: 0 })],
        products,
        1,
      ),
    ).toEqual([])
  })
})

describe('groupCafeCardsByPurchase', () => {
  it('returns [] while data is loading', () => {
    expect(groupCafeCardsByPurchase(undefined)).toEqual([])
  })

  it('groups by purchase_group_id and sums the total in cents', () => {
    const groups = groupCafeCardsByPurchase([
      card({ id: 1, purchase_group_id: 'g1', price: 1000 }),
      card({ id: 2, purchase_group_id: 'g2', price: 500 }),
      card({ id: 3, purchase_group_id: 'g1', price: 500 }),
    ])
    expect(
      groups.map((g) => [g.key, g.cards.map((c) => c.id), g.total]),
    ).toEqual([
      ['g1', [1, 3], 1500],
      ['g2', [2], 500],
    ])
  })

  it('groups legacy cards without group id by creation second', () => {
    const groups = groupCafeCardsByPurchase([
      card({ id: 1, created_at: '2025-03-01T09:15:30.100+00:00' }),
      card({ id: 2, created_at: '2025-03-01T09:15:30.900+00:00' }),
      card({ id: 3, created_at: '2025-03-01T09:15:31.000+00:00' }),
    ])
    expect(groups.map((g) => g.cards.map((c) => c.id))).toEqual([[1, 2], [3]])
    expect(groups[0]?.total).toBe(2000)
  })

  it('keeps two purchases in the same second apart (distinct keys)', () => {
    const at = '2026-05-01T12:00:00.000+00:00'
    const groups = groupCafeCardsByPurchase([
      card({ id: 1, created_at: at, purchase_group_id: 'a' }),
      card({ id: 2, created_at: at, purchase_group_id: 'b' }),
    ])
    expect(groups).toHaveLength(2)
    expect(new Set(groups.map((g) => g.key)).size).toBe(2)
  })
})

describe('cafe card statistics', () => {
  const cards = [
    card({ id: 1, price: 1000 }),
    card({ id: 2, price: 500 }),
    card({ id: 3, price: 1000 }),
    card({ id: 4, price: 2000 }),
  ]

  it('getSumCafeCards sums sold card value in cents', () => {
    expect(getSumCafeCards(cards)).toBe(4500)
    expect(getSumCafeCards([])).toBe(0)
  })

  it('getSumCafeCardsGrouped counts every card amount, highest first', () => {
    expect(getSumCafeCardsGrouped(cards)).toEqual([
      { price: 2000, count: 1 },
      { price: 1000, count: 2 },
      { price: 500, count: 1 },
    ])
    expect(getSumCafeCardsGrouped([])).toEqual([])
  })

  it('formatCafeCardGroups renders the per-amount summary', () => {
    expect(formatCafeCardGroups(getSumCafeCardsGrouped(cards))).toBe(
      '20€ x 1 | 10€ x 2 | 5€ x 1',
    )
    expect(formatCafeCardGroups([{ price: 250, count: 3 }])).toBe('2,50€ x 3')
    expect(formatCafeCardGroups([])).toBe('')
  })

  it('getSumCafeCardsOrders sums finished orders paid with a cafe card', () => {
    const orders = [
      { price: 280, payment_method: 'cafe_card', status: 'finished' },
      { price: 350, payment_method: 'cafe_card', status: 'finished' },
      { price: 999, payment_method: 'cafe_card', status: 'canceled' },
      { price: 400, payment_method: 'cash', status: 'finished' },
    ] as unknown as OrdersAndItems
    expect(getSumCafeCardsOrders(orders)).toBe(630)
  })
})
