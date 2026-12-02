import { imgPlaceHolder } from '@/data/data'
import { type Product } from '@/data/useProducts'
import { centsToEuro } from '@/generalHelperFunctions/currencyHelperFunction'
import { ShoppingBag, Trash2 } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

import { type ProductOrder } from './orderCartLogic'
import { calcSingleOrderItemPrice } from './utilityFunctions/handleOrder'

type CartContentsProps = {
  dataOrderItems: ProductOrder[]
  handleDeleteOrderItem: (id: string) => void
  products: Product[]
}

/** Cart lines (image, name, option, extras, quantity, line price, delete) */
const CartContents = ({
  dataOrderItems,
  handleDeleteOrderItem,
  products,
}: CartContentsProps) => {
  if (dataOrderItems.length === 0) {
    return (
      <div className="text-muted-foreground flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center text-sm">
        <ShoppingBag className="h-7 w-7 opacity-50" />
        <p>Noch nichts im Warenkorb.</p>
        <p className="text-xs">Tippe links auf ein Produkt.</p>
      </div>
    )
  }

  return (
    <ul className="divide-y">
      {dataOrderItems.map((orderItem) => {
        const product = products.find(
          (product) => product.id === orderItem.product_id,
        )
        if (!product) {
          return null
        }
        return (
          <li key={orderItem.id} className="flex items-center gap-3 py-2">
            <img
              src={
                product.images && product.images.length > 0
                  ? product.images[0]
                  : imgPlaceHolder
              }
              alt=""
              loading="lazy"
              className="bg-muted h-10 w-10 shrink-0 rounded-lg object-cover"
            />

            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-medium leading-snug">
                <span className="tabular-nums text-amber-600 dark:text-amber-500">
                  {orderItem.quantity}×
                </span>{' '}
                {product.name}
              </p>
              {orderItem.option?.name && (
                <Badge variant="secondary" className="mt-0.5 font-normal">
                  {orderItem.option.name}
                </Badge>
              )}
              {orderItem.extras && orderItem.extras.length > 0 && (
                <p className="text-muted-foreground mt-0.5 text-xs leading-snug">
                  {orderItem.extras
                    .map(
                      (extra) =>
                        `${extra.quantity}× ${extra.name} (${centsToEuro(
                          parseInt(extra.price) * extra.quantity!,
                        )} €)`,
                    )
                    .join(', ')}
                </p>
              )}
            </div>

            <span className="shrink-0 text-sm font-semibold tabular-nums">
              {centsToEuro(calcSingleOrderItemPrice(orderItem, product))} €
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-destructive -mr-2 h-11 w-11 shrink-0"
              aria-label={`${product.name} entfernen`}
              onClick={() => handleDeleteOrderItem(orderItem.id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        )
      })}
    </ul>
  )
}

export default CartContents
