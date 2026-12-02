// Pure (React-free) logic of the NewOrder cash-register screen: cart
// operations, order/order-item payloads, stock check, custom/cash price
// helpers. Covered by tests/orderCartLogic.test.ts — keep it side-effect free.
import { type OrdersAndItemsV2 } from '@/data/useOrders'
import { type Category } from '@/data/useProductCategories'
import { type Product } from '@/data/useProducts'
import {
  EuroToCents,
  centsToEuro,
} from '@/generalHelperFunctions/currencyHelperFunction'
import {
  type ProductExtra,
  type ProductWithVariations,
  type Variation,
} from '@/lib/customTypes'
import { type Json } from '@/services/supabase.types'

import { getOpenOrdersCount } from './utilityFunctions/getInventoryCount'
import {
  calcOrderPrice,
  calcSingleOrderItemPrice,
} from './utilityFunctions/handleOrder'

export type GroupedProducts = {
  [key: string]: ProductWithVariations[]
}

/** One cart line. Prices are always derived from `products` (cents). */
export type ProductOrder = {
  id: string
  product_id: number
  quantity: number
  comment: string
  extras: ProductExtra[]
  option: Variation | null
}

export type StockWarning = {
  name: string
  available: number
  requested: number
}

/** Order data computed when "Bezahlen" is clicked, held until payment is confirmed */
export type PendingOrderData = {
  orderPrice: number
  uniqueCategories: string[]
  uniqueProducts: string[]
}

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------

/** Random 6-char local id for a cart line (not persisted to the DB) */
export const generateOrderItemId = () =>
  Math.random().toString(36).substring(2, 8)

export const createOrderItem = (
  product_id: number,
  quantity: number,
  productComment: string,
  selectedOption: Variation | null,
  selectExtras: ProductExtra[] | [],
  id: string = generateOrderItemId(),
): ProductOrder => ({
  id: id,
  product_id: product_id,
  quantity: quantity,
  comment: productComment,
  extras: selectExtras,
  option: selectedOption,
})

/** Appends a line. Identical items are NOT merged — each add is its own line. */
export const addOrderItem = (items: ProductOrder[], newItem: ProductOrder) => [
  ...items,
  newItem,
]

/** Removes a single cart line by its local id */
export const removeOrderItemById = (items: ProductOrder[], id: string) =>
  items.filter((item) => item.id !== id)

/** Removes every cart line of a product (all options/extras variants) */
export const removeProductFromCart = (
  items: ProductOrder[],
  product_id: number,
) => items.filter((item) => item.product_id !== product_id)

/** A cafe-card purchase can't be paid with a cafe card */
export const cartContainsCafeCard = (
  items: ProductOrder[],
  products: Product[] | undefined,
) =>
  items.some(
    (item) => products?.find((p) => p.id === item.product_id)?.is_cafe_card,
  )

// ---------------------------------------------------------------------------
// Edit order (new-order/edit/:orderId)
// ---------------------------------------------------------------------------

type EditOrderItemSource = {
  product_id: number
  quantity: number
  comment: string | null
  extras: Json[]
  option: Json | null
}

/**
 * Turns the OrderItems of an existing order back into cart lines. Every
 * other column of the row (order_price, product_name, Products, ...) is
 * spread along unchanged; a fresh local id replaces the DB id.
 */
export const editOrderItemsToCart = <T extends EditOrderItemSource>(
  orderItems: T[],
  makeId: () => string = generateOrderItemId,
): ProductOrder[] =>
  orderItems.map((item) => ({
    ...item,
    id: makeId(),
    comment: item.comment ?? '',
    extras: item.extras as ProductExtra[],
    option: item.option as Variation,
  }))

/**
 * True if the stored order price differs from the price recalculated from
 * the current product prices — the edit screen then switches on
 * "abweichender Preis" with the stored price.
 */
export const isEditOrderCustomPrice = (
  orderItems: ProductOrder[],
  products: Product[],
  storedPrice: number,
) => calcOrderPrice({ dataOrderItems: orderItems, products }) !== storedPrice

/**
 * The edit cart is initialized exactly once per order id, and only once both
 * the order (matching the URL id) and the products are loaded. Recalculating
 * the price without products would give 0 and wrongly switch on
 * "abweichender Preis".
 */
export const shouldInitEditCart = ({
  orderId,
  loadedOrderId,
  productsLoaded,
  initializedOrderId,
}: {
  /** :orderId from the URL (undefined = new order) */
  orderId: string | undefined
  /** id of the loaded edit order (undefined/null while loading) */
  loadedOrderId: number | null | undefined
  productsLoaded: boolean
  /** order id the edit cart was already initialized for */
  initializedOrderId: string | undefined
}) =>
  orderId !== undefined &&
  loadedOrderId != null &&
  loadedOrderId === Number(orderId) &&
  productsLoaded &&
  initializedOrderId !== orderId

/** "abweichender Preis" state when an order is loaded into the edit screen */
export const editOrderPriceState = (
  orderItems: ProductOrder[],
  products: Product[],
  storedPrice: number,
) =>
  isEditOrderCustomPrice(orderItems, products, storedPrice)
    ? { customPrice: true, customPriceValue: centsToEuro(storedPrice) }
    : { customPrice: false, customPriceValue: '' }

// ---------------------------------------------------------------------------
// Prices
// ---------------------------------------------------------------------------

/** "Bezahlter Preis" field (euro string, "3,50") -> cents; null if empty/invalid */
export const parseCustomPrice = (customPriceValue: string): number | null => {
  const cents = EuroToCents(customPriceValue)
  return Number.isFinite(cents) && cents >= 0 ? cents : null
}

/**
 * Price that is charged: custom price (euro string) or the cart sum (cents).
 * null = custom price is on but the field is empty/invalid — "Bezahlen" must
 * be blocked (never charge NaN, never silently assume 0).
 */
export const resolveOrderPrice = (
  customPrice: boolean,
  customPriceValue: string,
  sumOrderPrice: number,
): number | null =>
  customPrice ? parseCustomPrice(customPriceValue) : sumOrderPrice

/**
 * Formats raw input of the "Bezahlter Preis" field: keeps digits only and
 * treats the last two as cents ("350" -> "3,50", "5" -> ",5").
 */
export const formatCustomPriceInput = (inputValue: string) => {
  inputValue = inputValue.replace(/\D/g, '')
  //remove any existing decimal
  const p = inputValue.replace(',', '')

  //get everything except the last 2 digits
  const l = p.substring(-2, p.length - 2)

  //get the last 2 digits
  const r = p.substring(p.length - 2, p.length)

  inputValue = l + ',' + r
  if (inputValue === ',') inputValue = ''
  return inputValue
}

/**
 * Cash dialog "Gegeben" field (euro, "4.35" or "4,35") -> integer cents.
 * Rounded, because 4.35 * 100 = 434.99999999999994. null if empty/invalid.
 */
export const cashGivenToCents = (cashGiven: string): number | null => {
  if (!cashGiven.trim()) return null
  const euro = parseFloat(cashGiven.replace(',', '.'))
  return Number.isFinite(euro) ? Math.round(euro * 100) : null
}

/** Cash dialog: show "Rückgeld" once the given amount (euro) covers the price (cents) */
export const shouldShowCashChange = (cashGiven: string, orderPrice: number) => {
  const givenCents = cashGivenToCents(cashGiven)
  return givenCents !== null && givenCents >= orderPrice
}

/** Cash dialog: change as "x,yz" (cashGiven in euro, orderPrice in cents) */
export const formatCashChange = (cashGiven: string, orderPrice: number) =>
  centsToEuro((cashGivenToCents(cashGiven) ?? 0) - orderPrice)

/** cafe_card / free_drink fall back to cash after an order; others are kept */
export const keepsPaymentMethodOnReset = (paymentMethod: string) =>
  paymentMethod !== 'cafe_card' && paymentMethod !== 'free_drink'

// ---------------------------------------------------------------------------
// Stock check
// ---------------------------------------------------------------------------

/**
 * Products whose summed cart quantity exceeds stock minus the quantity
 * already queued in open orders. Products without stock (null) are skipped.
 */
export const findStockWarnings = (
  dataOrderItems: ProductOrder[],
  products: Product[],
  openOrders: OrdersAndItemsV2,
): StockWarning[] => {
  const warnings: StockWarning[] = []
  const qtyByProduct = new Map<number, number>()
  for (const item of dataOrderItems) {
    qtyByProduct.set(
      item.product_id,
      (qtyByProduct.get(item.product_id) ?? 0) + item.quantity,
    )
  }
  for (const [productId, orderQty] of qtyByProduct) {
    const product = products.find((p) => p.id === productId)
    if (!product || product.stock == null) continue
    const queued = getOpenOrdersCount(productId, openOrders)
    const available = product.stock - queued
    if (orderQty > available) {
      warnings.push({
        name: product.name,
        available: Math.max(0, available),
        requested: orderQty,
      })
    }
  }
  return warnings
}

// ---------------------------------------------------------------------------
// Payloads
// ---------------------------------------------------------------------------

/** Receipt lines sent to the Pi print server (order_id is a placeholder) */
export const buildPrintOrderItems = (
  dataOrderItems: ProductOrder[],
  products: Product[] | undefined,
) =>
  dataOrderItems.map((item) => {
    const current_product = products?.find((p) => p.id === item.product_id)
    return {
      comment: item.comment,
      order_id: 'unkown',
      product_id: item.product_id,
      product_name: current_product?.name || 'unkown',
      order_price: calcSingleOrderItemPrice(item, current_product),
      quantity: item.quantity,
      category: current_product?.category || 'unkown',
      extras: item.extras,
      option: item.option,
    }
  })

/**
 * OrderItems insert payload. Product name and price are copied at order
 * time, because OrderItems only reference product_id and prices can change.
 */
export const buildOrderItemsPayload = (
  dataOrderItems: ProductOrder[],
  products: Product[] | undefined,
  order_id: number,
) =>
  dataOrderItems.map((item) => {
    const current_product = products?.find(
      (product) => product.id === item.product_id,
    )
    return {
      comment: item.comment,
      order_id: order_id,
      product_id: item.product_id,
      product_name: current_product?.name || 'unkown',
      order_price: calcSingleOrderItemPrice(item, current_product),
      quantity: item.quantity,
      option: item.option,
      extras: item.extras,
    }
  })

type OrderPayloadInput = {
  orderName: string
  orderComment: string
  paymentMethod: string
  orderPrice: number
  uniqueCategories: string[]
  uniqueProducts: string[]
  tableNumber: string
  customPrice: boolean
  selectedRevenueStream: number | null
  /** Only set when editing: the edited order keeps its order number */
  editOrderNumber?: string
}

/** Orders insert payload */
export const buildOrderPayload = (input: OrderPayloadInput) => ({
  customer_name: input.orderName,
  comment: input.orderComment,
  payment_method: input.paymentMethod,
  price: input.orderPrice,
  status: 'waiting' as const,
  categories: input.uniqueCategories,
  product_ids: input.uniqueProducts,
  table_number: input.tableNumber,
  custom_price: input.customPrice,
  revenue_stream_id: input.selectedRevenueStream,
  ...(input.editOrderNumber !== undefined
    ? { order_number: input.editOrderNumber }
    : {}),
})

/** Body for the `sumup-terminal-checkout` edge function */
export const buildTerminalCheckoutBody = (
  dataOrderItems: ProductOrder[],
  customPrice: boolean,
  orderPrice: number,
) => ({
  order_items: dataOrderItems.map((item) => ({
    product_id: item.product_id,
    quantity: item.quantity,
    extras: item.extras,
    option: item.option,
    comment: item.comment,
  })),
  custom_price_value: customPrice ? orderPrice : null,
})

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

/** Products per category (unfiltered) for the sidebar badges */
export const countProductsByCategory = (products: Product[] | undefined) => {
  const productCountByCategory: Record<string, number> = {}
  products?.forEach((p) => {
    productCountByCategory[p.category] =
      (productCountByCategory[p.category] ?? 0) + 1
  })
  return productCountByCategory
}

/** Category -> color: own color, else a palette color by index, else amber */
export const buildCategoryColorMap = (
  dataCategories: Category[] | undefined,
  defaultColors: string[],
) => {
  const map: Record<string, string> = {}
  dataCategories?.forEach((cat, i) => {
    map[cat.category] =
      cat.color ?? defaultColors[i % defaultColors.length] ?? '#f59e0b'
  })
  return map
}

/** Filter-popover checkbox: add or remove a category */
export const toggleCategory = (
  selectedCategories: string[],
  checked: string | boolean,
  value: string,
) =>
  checked
    ? [...selectedCategories, value]
    : selectedCategories.filter((item) => item !== value)
