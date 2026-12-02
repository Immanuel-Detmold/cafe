import { type Product } from '@/data/useProducts'
import { type ProductExtra, type Variation } from '@/lib/customTypes'
import { useMemo, useState } from 'react'

import {
  type ProductOrder,
  addOrderItem,
  cartContainsCafeCard,
  createOrderItem,
  removeOrderItemById,
  removeProductFromCart,
} from './orderCartLogic'
import { calcOrderPrice } from './utilityFunctions/handleOrder'

/**
 * Cart lines of the NewOrder screen. Add/remove persist the cart to
 * sessionStorage('orderItems') unless `persist` is false (edit mode, so an
 * edited order never replaces the parked new-order cart); loading it back
 * and edit-order loading happen in NewOrder.tsx via `setDataOrderItems`.
 */
export const useOrderCart = (
  products: Product[] | undefined,
  persist: boolean = true,
) => {
  const [dataOrderItems, setDataOrderItems] = useState<ProductOrder[]>([])

  const saveToSession = (items: ProductOrder[]) => {
    if (persist) sessionStorage.setItem('orderItems', JSON.stringify(items))
  }

  // Always derived from the cart and the current product prices (cents)
  const sumOrderPrice = useMemo(
    () =>
      calcOrderPrice({
        dataOrderItems: dataOrderItems,
        products: products || [],
      }),
    [dataOrderItems, products],
  )

  // Only local, no database
  const handleAddOrder = (
    product_id: number,
    quantity: number,
    productComment: string,
    selectedOption: Variation | null,
    selectExtras: ProductExtra[] | [],
  ): void => {
    const newOrderItem = createOrderItem(
      product_id,
      quantity,
      productComment,
      selectedOption,
      selectExtras,
    )

    setDataOrderItems((prevDataOrderItems) => {
      const updatedItems = addOrderItem(prevDataOrderItems, newOrderItem)
      saveToSession(updatedItems)
      return updatedItems
    })
  }

  // Delete one line from the order list
  const handleDeleteOrderItem = (id: string) => {
    const updatedOrderItems = removeOrderItemById(dataOrderItems, id)

    setDataOrderItems(() => {
      saveToSession(updatedOrderItems)
      return updatedOrderItems
    })
  }

  // Delete all lines of a product
  const handleRemoveProductFromCart = (product_id: number) => {
    setDataOrderItems((prev) => {
      const updated = removeProductFromCart(prev, product_id)
      saveToSession(updated)
      return updated
    })
  }

  // Paying for a cafe-card purchase with a cafe card doesn't make sense
  const cartHasCafeCard = useMemo(
    () => cartContainsCafeCard(dataOrderItems, products),
    [dataOrderItems, products],
  )

  return {
    dataOrderItems,
    setDataOrderItems,
    sumOrderPrice,
    handleAddOrder,
    handleDeleteOrderItem,
    handleRemoveProductFromCart,
    cartHasCafeCard,
  }
}
