import type { Product } from '@/data/useProducts'
import {
  type CartItem,
  calcCartItemPrice,
} from '@/pages/MenuCard/MenuCartContext'
import { calcSingleOrderItemPrice } from '@/pages/NewOrder/utilityFunctions/handleOrder'
import { describe, expect, it } from 'vitest'

// Prices: Products.price is in cents (number); option/extra prices are cents
// as strings (CreateProductV2 strips the separator before saving).
const latte = {
  id: 1,
  name: 'Latte',
  price: 320,
  options: [{ id: 'o1', name: 'Groß', price: '390' }],
  extras: [
    { id: 'e1', name: 'Hafermilch', price: '50' },
    { id: 'e2', name: 'Sirup', price: '40' },
  ],
} as unknown as Product

const cartItem = (overrides: Partial<CartItem>): CartItem => ({
  id: 'x',
  product_id: 1,
  quantity: 1,
  extras: [],
  option: null,
  ...overrides,
})

describe('calcCartItemPrice (menu cart line total, cents)', () => {
  it('uses the base price times quantity', () => {
    expect(calcCartItemPrice(cartItem({ quantity: 3 }), latte)).toBe(960)
  })

  it('replaces the base price with the option price', () => {
    const option = { id: 'o1', name: 'Groß', price: '390' }
    expect(calcCartItemPrice(cartItem({ option, quantity: 2 }), latte)).toBe(
      780,
    )
  })

  it('adds extras (with their own quantity) per unit before multiplying', () => {
    const item = cartItem({
      quantity: 2,
      extras: [
        { id: 'e1', name: 'Hafermilch', price: '50' },
        { id: 'e2', name: 'Sirup', price: '40', quantity: 2 },
      ],
    })
    // (320 + 50 + 2 * 40) * 2
    expect(calcCartItemPrice(item, latte)).toBe(900)
  })

  it('is 0 for an unknown product', () => {
    expect(calcCartItemPrice(cartItem({}), undefined)).toBe(0)
  })

  it('rounds to whole cents', () => {
    const item = cartItem({
      extras: [{ id: 'e', name: 'x', price: '0.4' }],
      quantity: 3,
    })
    expect(calcCartItemPrice(item, latte)).toBe(Math.round((320 + 0.4) * 3))
  })

  it('cart total is the sum of line totals', () => {
    const items = [
      cartItem({ quantity: 2 }),
      cartItem({ option: { id: 'o1', name: 'Groß', price: '390' } }),
    ]
    const total = items.reduce((s, i) => s + calcCartItemPrice(i, latte), 0)
    expect(total).toBe(640 + 390)
  })
})

describe('menu cart and NewOrder agree on line totals', () => {
  const cases: Array<Partial<CartItem>> = [
    { quantity: 1 },
    { quantity: 4 },
    { option: { id: 'o1', name: 'Groß', price: '390' }, quantity: 2 },
    {
      quantity: 3,
      extras: [
        { id: 'e1', name: 'Hafermilch', price: '50' },
        { id: 'e2', name: 'Sirup', price: '40', quantity: 3 },
      ],
    },
  ]

  it.each(cases)('same cents for %o', (overrides) => {
    const item = cartItem(overrides)
    const orderItem = { ...item } as unknown as Parameters<
      typeof calcSingleOrderItemPrice
    >[0]
    expect(calcSingleOrderItemPrice(orderItem, latte)).toBe(
      calcCartItemPrice(item, latte),
    )
  })
})
