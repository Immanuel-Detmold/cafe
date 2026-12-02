import { OrderItem } from '@/data/useOrders'
import { Product } from '@/data/useProducts'
import { ConsumptionType } from '@/pages/AllProducts/CreateProduct/CreateProductV2'

/**
 * Parses a consumption quantity ("1.5" or German "1,5") as a decimal number.
 * parseInt would truncate "1.5" to 1. Empty/invalid input counts as 0.
 */
export const parseConsumptionQuantity = (quantity: string): number => {
  const value = Number(quantity.trim().replace(',', '.'))
  return Number.isFinite(value) ? value : 0
}

// Round away float noise (0.1 + 0.2) and render without trailing zeros.
const formatConsumptionQuantity = (value: number): string =>
  String(Math.round(value * 1000) / 1000)

export const getAllConsumptions = (
  orderItems: OrderItem[],
  productData: Product[],
) => {
  const consumptions: ConsumptionType[] = []

  orderItems.forEach((item) => {
    const product = productData.find(
      (product) => product.id === item.product_id,
    )
    if (product) {
      // If Product has consumption
      const productConsumption = product.consumption as ConsumptionType[]
      if (productConsumption) {
        // First add quantity to the consumption
        const consumption = productConsumption.map((consumption) => {
          return {
            ...consumption,
            quantity: formatConsumptionQuantity(
              parseConsumptionQuantity(consumption.quantity) * item.quantity,
            ),
          }
        })

        // Add consumption to the list: If consumption in list, thenn make addition to quanitity
        consumption.forEach((consumption) => {
          const index = consumptions.findIndex(
            (c) => c.name === consumption.name,
          )
          if (index !== -1) {
            const c = consumptions[index]
            if (c) {
              c.quantity = formatConsumptionQuantity(
                parseConsumptionQuantity(c.quantity) +
                  parseConsumptionQuantity(consumption.quantity),
              )
            }

            // If Consumption is not in the list then add it
          } else {
            consumptions.push(consumption)
          }
        })
      }
    }
  })

  return consumptions
}
