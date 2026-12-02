import { type OrdersAndItemsV2 } from '@/data/useOrders'
import { type Category } from '@/data/useProductCategories'
import { type Product } from '@/data/useProducts'
import {
  EuroToCents,
  centsToEuro,
} from '@/generalHelperFunctions/currencyHelperFunction'
import { type ProductExtra, type Variation } from '@/lib/customTypes'
import {
  type ProductOrder,
  addOrderItem,
  buildCategoryColorMap,
  buildOrderItemsPayload,
  buildOrderPayload,
  buildPrintOrderItems,
  buildTerminalCheckoutBody,
  cartContainsCafeCard,
  cashGivenToCents,
  countProductsByCategory,
  createOrderItem,
  editOrderItemsToCart,
  editOrderPriceState,
  findStockWarnings,
  formatCashChange,
  formatCustomPriceInput,
  generateOrderItemId,
  isEditOrderCustomPrice,
  keepsPaymentMethodOnReset,
  parseCustomPrice,
  removeOrderItemById,
  removeProductFromCart,
  resolveOrderPrice,
  shouldInitEditCart,
  shouldShowCashChange,
  toggleCategory,
} from '@/pages/NewOrder/orderCartLogic'
import {
  calcOrderPrice,
  calcSingleOrderItemPrice,
  getProductIds,
  getShoppingCartCount,
  getUniqueCategories,
} from '@/pages/NewOrder/utilityFunctions/handleOrder'
import { describe, expect, it } from 'vitest'

// All prices are integer cents (Products.price: number, option/extra price: cents as string)
const makeProduct = (overrides: Partial<Product>): Product => ({
  advertisement: false,
  category: 'Kaffee',
  consumption: null,
  created_at: '2026-01-01T00:00:00Z',
  deleted: false,
  description: null,
  extras: [],
  id: 1,
  image: null,
  images: null,
  is_cafe_card: false,
  menu_split_options: false,
  method: null,
  name: 'Produkt',
  only_advertisement_screen: false,
  options: [],
  paused: false,
  price: 300,
  short_description: null,
  show_consumption: false,
  show_on_menu: true,
  show_stock_colors: false,
  show_stock_menu: false,
  stock: null,
  user_id: null,
  ...overrides,
})

const item = (overrides: Partial<ProductOrder>): ProductOrder => ({
  id: 'line1',
  product_id: 1,
  quantity: 1,
  comment: '',
  extras: [],
  option: null,
  ...overrides,
})

const option = (price: string): Variation => ({
  id: 'o1',
  name: 'Groß',
  price,
})
const extra = (price: string, quantity?: number): ProductExtra => ({
  id: `e${price}`,
  name: 'Sirup',
  price,
  ...(quantity !== undefined ? { quantity } : {}),
})

const cappuccino = makeProduct({ id: 1, name: 'Cappuccino', price: 280 })
const kuchen = makeProduct({
  id: 2,
  name: 'Apfelkuchen',
  category: 'Kuchen',
  price: 350,
  stock: 3,
})
const cafeCard = makeProduct({
  id: 3,
  name: 'Café Karte',
  category: 'Karten',
  price: 2000,
  is_cafe_card: true,
})
const products = [cappuccino, kuchen, cafeCard]

describe('calcSingleOrderItemPrice', () => {
  it('uses the product price times quantity', () => {
    expect(calcSingleOrderItemPrice(item({ quantity: 3 }), cappuccino)).toBe(
      840,
    )
  })

  it('an option replaces the base price', () => {
    expect(
      calcSingleOrderItemPrice(item({ option: option('320') }), cappuccino),
    ).toBe(320)
  })

  it('an option price of 0 still replaces the base price', () => {
    expect(
      calcSingleOrderItemPrice(item({ option: option('0') }), cappuccino),
    ).toBe(0)
  })

  it('adds extras (quantity defaults to 1) before multiplying by quantity', () => {
    const line = item({
      quantity: 2,
      option: option('320'),
      extras: [extra('50'), extra('30', 3)],
    })
    // (320 + 50*1 + 30*3) * 2
    expect(calcSingleOrderItemPrice(line, cappuccino)).toBe(920)
  })

  it('returns 0 for an unknown/deleted product', () => {
    expect(calcSingleOrderItemPrice(item({}), undefined)).toBe(0)
  })

  it('rounds each line to whole cents (like MenuCart and the edge function)', () => {
    // (280 + 33.3 * 1) * 1 = 313.3 -> 313
    expect(
      calcSingleOrderItemPrice(item({ extras: [extra('33.3')] }), cappuccino),
    ).toBe(313)
    // (320.5 + 0) * 3 = 961.5 -> 962
    expect(
      calcSingleOrderItemPrice(
        item({ quantity: 3, option: option('320.5') }),
        cappuccino,
      ),
    ).toBe(962)
    // float noise: (10.1 + 20.2) * 3 = 90.89999999999999 -> 91
    expect(
      calcSingleOrderItemPrice(
        item({ quantity: 3, option: option('10.1'), extras: [extra('20.2')] }),
        cappuccino,
      ),
    ).toBe(91)
  })
})

describe('calcOrderPrice', () => {
  it('empty cart is 0', () => {
    expect(calcOrderPrice({ dataOrderItems: [], products })).toBe(0)
  })

  it('sums the rounded line prices (always an integer)', () => {
    const cart = [
      item({ id: 'a', option: option('100.4') }),
      item({ id: 'b', option: option('100.4') }),
    ]
    // 100 + 100, not round(200.8) = 201: rounded per line like the edge function
    expect(calcOrderPrice({ dataOrderItems: cart, products })).toBe(200)
  })

  it('sums all lines, unknown products count 0', () => {
    const cart = [
      item({ id: 'a', product_id: 1, quantity: 2 }),
      item({ id: 'b', product_id: 2, extras: [extra('50')] }),
      item({ id: 'c', product_id: 999 }),
    ]
    expect(calcOrderPrice({ dataOrderItems: cart, products })).toBe(
      280 * 2 + 350 + 50,
    )
  })

  it('stays exact because everything is integer cents (no 0.1 + 0.2 drift)', () => {
    const ten = makeProduct({ id: 10, price: 10 })
    const twenty = makeProduct({ id: 20, price: 20 })
    const cart = [
      item({ id: 'a', product_id: 10 }),
      item({ id: 'b', product_id: 20 }),
    ]
    const sum = calcOrderPrice({
      dataOrderItems: cart,
      products: [ten, twenty],
    })
    expect(sum).toBe(30)
    expect(centsToEuro(sum)).toBe('0,30')
  })

  it('without loaded products the sum is 0', () => {
    expect(calcOrderPrice({ dataOrderItems: [item({})], products: [] })).toBe(0)
  })
})

describe('cart operations', () => {
  it('createOrderItem maps arguments to a cart line', () => {
    const opt = option('320')
    const extras = [extra('50')]
    expect(createOrderItem(1, 2, 'ohne Zucker', opt, extras, 'x1')).toEqual({
      id: 'x1',
      product_id: 1,
      quantity: 2,
      comment: 'ohne Zucker',
      extras,
      option: opt,
    })
  })

  it('generates short random ids', () => {
    const id = createOrderItem(1, 1, '', null, []).id
    expect(id).toMatch(/^[a-z0-9]{1,6}$/)
    expect(generateOrderItemId()).toMatch(/^[a-z0-9]{1,6}$/)
  })

  it('addOrderItem appends and does NOT merge identical items', () => {
    const a = item({ id: 'a' })
    const b = item({ id: 'b' }) // same product/option/extras as a
    const cart = addOrderItem([a], b)
    expect(cart).toEqual([a, b])
    expect(getShoppingCartCount(cart)).toBe(2)
  })

  it('addOrderItem does not mutate the previous cart', () => {
    const prev = [item({ id: 'a' })]
    addOrderItem(prev, item({ id: 'b' }))
    expect(prev).toHaveLength(1)
  })

  it('removeOrderItemById removes one line only', () => {
    const cart = [item({ id: 'a' }), item({ id: 'b' })]
    expect(removeOrderItemById(cart, 'a').map((i) => i.id)).toEqual(['b'])
    expect(removeOrderItemById(cart, 'zzz')).toEqual(cart)
  })

  it('removeProductFromCart removes every line of that product', () => {
    const cart = [
      item({ id: 'a', product_id: 1 }),
      item({ id: 'b', product_id: 1, option: option('320') }),
      item({ id: 'c', product_id: 2 }),
    ]
    expect(removeProductFromCart(cart, 1).map((i) => i.id)).toEqual(['c'])
  })

  it('removing the last line leaves an empty cart with sum 0', () => {
    const cart = removeOrderItemById([item({ id: 'a' })], 'a')
    expect(cart).toEqual([])
    expect(calcOrderPrice({ dataOrderItems: cart, products })).toBe(0)
  })

  it('cartContainsCafeCard', () => {
    expect(cartContainsCafeCard([item({ product_id: 3 })], products)).toBe(true)
    expect(cartContainsCafeCard([item({ product_id: 1 })], products)).toBe(
      false,
    )
    expect(cartContainsCafeCard([], products)).toBe(false)
    expect(cartContainsCafeCard([item({ product_id: 3 })], undefined)).toBe(
      false,
    )
  })

  it('getUniqueCategories / getProductIds', () => {
    const cart = [
      item({ id: 'a', product_id: 1 }),
      item({ id: 'b', product_id: 1 }),
      item({ id: 'c', product_id: 2 }),
      item({ id: 'd', product_id: 999 }),
    ]
    expect(getUniqueCategories(cart, products)).toEqual(['Kaffee', 'Kuchen'])
    // Not de-duplicated, unknown products included
    expect(getProductIds(cart)).toEqual(['1', '1', '2', '999'])
  })
})

describe('edit order', () => {
  const dbItems = [
    {
      id: 77,
      order_id: 5,
      product_id: 1,
      product_name: 'Cappuccino',
      order_price: 640,
      quantity: 2,
      comment: null,
      extras: [{ id: 'e1', name: 'Sirup', price: '40' }],
      option: null,
      finished: false,
      created_at: '2026-01-01T00:00:00Z',
    },
    {
      id: 78,
      order_id: 5,
      product_id: 2,
      product_name: 'Apfelkuchen',
      order_price: 350,
      quantity: 1,
      comment: 'warm',
      extras: [],
      option: { id: 'o1', name: 'Groß', price: '350' },
      finished: false,
      created_at: '2026-01-01T00:00:00Z',
    },
  ]

  it('editOrderItemsToCart maps DB rows to cart lines with fresh ids', () => {
    let n = 0
    const cart = editOrderItemsToCart(dbItems, () => `id${++n}`)
    expect(cart.map((i) => i.id)).toEqual(['id1', 'id2'])
    expect(cart[0]?.comment).toBe('')
    expect(cart[1]?.comment).toBe('warm')
    expect(cart[0]?.extras).toEqual([{ id: 'e1', name: 'Sirup', price: '40' }])
    expect(cart[1]?.option?.price).toBe('350')
    // Other DB columns are carried along (they are dropped again by the payload builders)
    expect(cart[0]).toMatchObject({
      order_price: 640,
      product_name: 'Cappuccino',
    })
  })

  it('stored price equal to the recalculated price is not a custom price', () => {
    const cart = editOrderItemsToCart(dbItems)
    // (280 + 40) * 2 + 350
    expect(isEditOrderCustomPrice(cart, products, 990)).toBe(false)
  })

  it('stored price differing from the recalculated price is a custom price', () => {
    const cart = editOrderItemsToCart(dbItems)
    expect(isEditOrderCustomPrice(cart, products, 500)).toBe(true)
  })

  it('recalculates with CURRENT product prices', () => {
    const cart = editOrderItemsToCart(dbItems)
    const pricier = [makeProduct({ ...cappuccino, price: 300 }), kuchen]
    expect(isEditOrderCustomPrice(cart, pricier, 990)).toBe(true)
  })

  it('editOrderPriceState: custom price only if the stored price differs', () => {
    const cart = editOrderItemsToCart(dbItems)
    expect(editOrderPriceState(cart, products, 990)).toEqual({
      customPrice: false,
      customPriceValue: '',
    })
    expect(editOrderPriceState(cart, products, 500)).toEqual({
      customPrice: true,
      customPriceValue: '5,00',
    })
  })

  describe('shouldInitEditCart', () => {
    const ready = {
      orderId: '5',
      loadedOrderId: 5,
      productsLoaded: true,
      initializedOrderId: undefined,
    }

    it('initializes once order and products are loaded', () => {
      expect(shouldInitEditCart(ready)).toBe(true)
    })

    // Without products the recalculated sum is 0 and every order would be
    // flagged as custom price — so wait for the products.
    it('waits for the products when the order loads first', () => {
      expect(shouldInitEditCart({ ...ready, productsLoaded: false })).toBe(
        false,
      )
      const cart = editOrderItemsToCart(dbItems)
      expect(isEditOrderCustomPrice(cart, [], 990)).toBe(true)
    })

    it('waits for the order (and ignores a different loaded order)', () => {
      expect(shouldInitEditCart({ ...ready, loadedOrderId: undefined })).toBe(
        false,
      )
      expect(shouldInitEditCart({ ...ready, loadedOrderId: null })).toBe(false)
      expect(shouldInitEditCart({ ...ready, loadedOrderId: 4 })).toBe(false)
    })

    it('never re-initializes the same order (e.g. on a products refetch)', () => {
      expect(shouldInitEditCart({ ...ready, initializedOrderId: '5' })).toBe(
        false,
      )
    })

    it('initializes again for a different order', () => {
      expect(
        shouldInitEditCart({
          ...ready,
          orderId: '6',
          loadedOrderId: 6,
          initializedOrderId: '5',
        }),
      ).toBe(true)
    })

    it('never in new-order mode', () => {
      expect(shouldInitEditCart({ ...ready, orderId: undefined })).toBe(false)
    })
  })

  it('buildOrderPayload keeps the order number only when editing', () => {
    const base = {
      orderName: 'Anna',
      orderComment: 'Tisch am Fenster',
      paymentMethod: 'cash',
      orderPrice: 990,
      uniqueCategories: ['Kaffee'],
      uniqueProducts: ['1'],
      tableNumber: '4',
      customPrice: false,
      selectedRevenueStream: 2,
    }
    expect(buildOrderPayload(base)).toEqual({
      customer_name: 'Anna',
      comment: 'Tisch am Fenster',
      payment_method: 'cash',
      price: 990,
      status: 'waiting',
      categories: ['Kaffee'],
      product_ids: ['1'],
      table_number: '4',
      custom_price: false,
      revenue_stream_id: 2,
    })
    expect(buildOrderPayload(base)).not.toHaveProperty('order_number')
    expect(
      buildOrderPayload({ ...base, editOrderNumber: '17' }).order_number,
    ).toBe('17')
  })
})

describe('order item payloads', () => {
  const cart = [
    item({
      id: 'a',
      product_id: 1,
      quantity: 2,
      comment: 'Hafermilch',
      extras: [extra('40')],
    }),
    item({ id: 'b', product_id: 999 }),
  ]

  it('buildOrderItemsPayload copies name and line price at order time', () => {
    expect(buildOrderItemsPayload(cart, products, 42)).toEqual([
      {
        comment: 'Hafermilch',
        order_id: 42,
        product_id: 1,
        product_name: 'Cappuccino',
        order_price: 640,
        quantity: 2,
        option: null,
        extras: [extra('40')],
      },
      {
        comment: '',
        order_id: 42,
        product_id: 999,
        product_name: 'unkown',
        order_price: 0,
        quantity: 1,
        option: null,
        extras: [],
      },
    ])
  })

  it('payload line prices add up to the order sum', () => {
    const lines = buildOrderItemsPayload(cart, products, 1)
    const total = lines.reduce((s, l) => s + l.order_price, 0)
    expect(total).toBe(calcOrderPrice({ dataOrderItems: cart, products }))
  })

  it('buildOrderItemsPayload with products undefined falls back', () => {
    expect(buildOrderItemsPayload([item({})], undefined, 1)[0]).toMatchObject({
      product_name: 'unkown',
      order_price: 0,
    })
  })

  it('buildPrintOrderItems adds category and a placeholder order_id', () => {
    const lines = buildPrintOrderItems(cart, products)
    expect(lines[0]).toMatchObject({
      order_id: 'unkown',
      product_name: 'Cappuccino',
      category: 'Kaffee',
      order_price: 640,
    })
    expect(lines[1]).toMatchObject({
      category: 'unkown',
      product_name: 'unkown',
    })
  })

  it('buildTerminalCheckoutBody sends custom price only when set', () => {
    expect(buildTerminalCheckoutBody(cart, false, 640)).toEqual({
      order_items: [
        {
          product_id: 1,
          quantity: 2,
          extras: [extra('40')],
          option: null,
          comment: 'Hafermilch',
        },
        { product_id: 999, quantity: 1, extras: [], option: null, comment: '' },
      ],
      custom_price_value: null,
    })
    expect(buildTerminalCheckoutBody(cart, true, 500).custom_price_value).toBe(
      500,
    )
  })
})

describe('custom price', () => {
  it('formatCustomPriceInput treats the last two digits as cents', () => {
    expect(formatCustomPriceInput('350')).toBe('3,50')
    expect(formatCustomPriceInput('1234')).toBe('12,34')
    expect(formatCustomPriceInput('3,505')).toBe('35,05')
    expect(formatCustomPriceInput('12a3')).toBe('1,23')
    expect(formatCustomPriceInput('05')).toBe(',05')
    expect(formatCustomPriceInput('5')).toBe(',5')
    expect(formatCustomPriceInput('')).toBe('')
    expect(formatCustomPriceInput('abc')).toBe('')
  })

  it('resolveOrderPrice uses the cart sum unless custom price is on', () => {
    expect(resolveOrderPrice(false, '3,50', 990)).toBe(990)
    expect(resolveOrderPrice(true, '3,50', 990)).toBe(350)
    expect(resolveOrderPrice(true, '12,00', 990)).toBe(1200)
    expect(resolveOrderPrice(true, '0,00', 990)).toBe(0)
  })

  it('a partially typed value stays consistent with what is shown', () => {
    // "5" is shown as ",5" and charged as 5 cents
    expect(resolveOrderPrice(true, formatCustomPriceInput('5'), 990)).toBe(5)
  })

  it('round-trips the edit-order custom price (centsToEuro -> EuroToCents)', () => {
    expect(EuroToCents(centsToEuro(1234))).toBe(1234)
    expect(EuroToCents(centsToEuro(5))).toBe(5)
  })

  // Custom price on but the field empty: null -> "Bezahlen" is blocked with
  // a toast. Never NaN (was saved as Orders.price) and never a silent 0.
  it('empty custom price field resolves to null, not NaN or 0', () => {
    expect(resolveOrderPrice(true, '', 990)).toBeNull()
    expect(resolveOrderPrice(false, '', 990)).toBe(990)
  })

  it('parseCustomPrice', () => {
    expect(parseCustomPrice('3,50')).toBe(350)
    expect(parseCustomPrice(',05')).toBe(5)
    expect(parseCustomPrice('0,00')).toBe(0)
    expect(parseCustomPrice('')).toBeNull()
  })
})

describe('cash dialog', () => {
  it('shows change once the given amount covers the price', () => {
    expect(shouldShowCashChange('', 350)).toBe(false)
    expect(shouldShowCashChange('3', 350)).toBe(false)
    expect(shouldShowCashChange('3.50', 350)).toBe(true)
    expect(shouldShowCashChange('10', 350)).toBe(true)
  })

  it('formats change with comma and two decimals', () => {
    expect(formatCashChange('10', 350)).toBe('6,50')
    expect(formatCashChange('20', 1990)).toBe('0,10')
    expect(formatCashChange('0.3', 10)).toBe('0,20')
    expect(formatCashChange('5', 0)).toBe('5,00')
  })

  // Computed in integer cents: 4.35 * 100 = 434.99999999999994 used to hide
  // "Rückgeld 0,00 €" when paying exactly 4,35 €.
  it('exact payment shows change 0,00', () => {
    expect(shouldShowCashChange('4.35', 435)).toBe(true)
    expect(formatCashChange('4.35', 435)).toBe('0,00')
    expect(shouldShowCashChange('0.29', 29)).toBe(true)
    expect(formatCashChange('0.29', 29)).toBe('0,00')
    expect(shouldShowCashChange('4.36', 435)).toBe(true)
    expect(shouldShowCashChange('4.34', 435)).toBe(false)
  })

  it('cashGivenToCents rounds to integer cents', () => {
    expect(cashGivenToCents('4.35')).toBe(435)
    expect(cashGivenToCents('0.29')).toBe(29)
    expect(cashGivenToCents('4,35')).toBe(435)
    expect(cashGivenToCents('10')).toBe(1000)
    expect(cashGivenToCents('')).toBeNull()
    expect(cashGivenToCents('abc')).toBeNull()
  })
})

describe('stock check', () => {
  const openOrders = [
    { status: 'waiting', OrderItems: [{ product_id: 2, quantity: 1 }] },
    { status: 'finished', OrderItems: [{ product_id: 2, quantity: 5 }] },
  ] as unknown as OrdersAndItemsV2

  it('no warning when stock minus queued orders covers the cart', () => {
    expect(
      findStockWarnings(
        [item({ product_id: 2, quantity: 2 })],
        products,
        openOrders,
      ),
    ).toEqual([])
  })

  it('sums all lines of a product and subtracts only open orders', () => {
    const cart = [
      item({ id: 'a', product_id: 2, quantity: 2 }),
      item({ id: 'b', product_id: 2, quantity: 1, option: option('400') }),
    ]
    // stock 3 - 1 waiting = 2 available, 3 requested
    expect(findStockWarnings(cart, products, openOrders)).toEqual([
      { name: 'Apfelkuchen', available: 2, requested: 3 },
    ])
  })

  it('clamps available to 0 (shown as "Ausverkauft")', () => {
    const sold = [makeProduct({ ...kuchen, stock: 0 })]
    expect(
      findStockWarnings([item({ product_id: 2 })], sold, openOrders),
    ).toEqual([{ name: 'Apfelkuchen', available: 0, requested: 1 }])
  })

  it('ignores products without stock tracking and unknown products', () => {
    const cart = [
      item({ id: 'a', product_id: 1, quantity: 99 }),
      item({ id: 'b', product_id: 999, quantity: 99 }),
    ]
    expect(findStockWarnings(cart, products, openOrders)).toEqual([])
    expect(findStockWarnings([], products, openOrders)).toEqual([])
  })
})

describe('misc', () => {
  it('cafe_card and free_drink fall back to cash after an order', () => {
    expect(keepsPaymentMethodOnReset('cash')).toBe(true)
    expect(keepsPaymentMethodOnReset('terminal')).toBe(true)
    expect(keepsPaymentMethodOnReset('paypal')).toBe(true)
    expect(keepsPaymentMethodOnReset('cafe_card')).toBe(false)
    expect(keepsPaymentMethodOnReset('free_drink')).toBe(false)
  })

  it('countProductsByCategory', () => {
    expect(countProductsByCategory(products)).toEqual({
      Kaffee: 1,
      Kuchen: 1,
      Karten: 1,
    })
    expect(countProductsByCategory(undefined)).toEqual({})
  })

  it('buildCategoryColorMap: own color, then palette by index, then amber', () => {
    const cat = (category: string, color: string | null): Category => ({
      category,
      color,
      created_at: '',
      id: 1,
      sort_order: null,
    })
    expect(
      buildCategoryColorMap(
        [cat('A', '#111111'), cat('B', null), cat('C', null)],
        ['#aaaaaa', '#bbbbbb'],
      ),
    ).toEqual({ A: '#111111', B: '#bbbbbb', C: '#aaaaaa' })
    expect(buildCategoryColorMap([cat('A', null)], [])).toEqual({
      A: '#f59e0b',
    })
    expect(buildCategoryColorMap(undefined, ['#aaaaaa'])).toEqual({})
  })

  it('toggleCategory adds or removes a category', () => {
    expect(toggleCategory(['A'], true, 'B')).toEqual(['A', 'B'])
    expect(toggleCategory(['A', 'B'], false, 'A')).toEqual(['B'])
    expect(toggleCategory(['A'], 'indeterminate', 'B')).toEqual(['A', 'B'])
  })
})
