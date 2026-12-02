import { imgPlaceHolder } from '@/data/data'
import { type NewOrderView } from '@/data/newOrderViewStore'
import { Inventory } from '@/data/useInventory'
import { OrdersAndItemsV2 } from '@/data/useOrders'
import { centsToEuro } from '@/generalHelperFunctions/currencyHelperFunction'
import {
  ProductExtra,
  ProductWithVariations,
  Variation,
} from '@/lib/customTypes'
import { cn } from '@/lib/utils'
import { ShoppingCartIcon } from '@heroicons/react/24/outline'
import { PlusCircleIcon } from '@heroicons/react/24/outline'
import { MinusCircleIcon } from '@heroicons/react/24/outline'
import { TrashIcon } from '@heroicons/react/24/outline'
import { Label } from '@radix-ui/react-label'
import { PopoverClose } from '@radix-ui/react-popover'
import { useRef, useState } from 'react'
import { useEffect } from 'react'

import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

import { type ProductOrder } from './orderCartLogic'
import {
  getInventoryCount,
  getOpenOrdersCount,
} from './utilityFunctions/getInventoryCount'
import {
  calcSingleOrderItemPrice,
  centsToEuroString,
} from './utilityFunctions/handleOrder'

type propsProductInCategory = {
  products: ProductWithVariations[]
  dataOrderItems: ProductOrder[]
  openOrders: OrdersAndItemsV2
  handleAddOrder: (
    product_id: number,
    quantity: number,
    productComment: string,
    selectedOption: Variation | null,
    selectExtras: ProductExtra[] | [],
  ) => void
  handleRemoveProductFromCart: (product_id: number) => void
  InventoryData: Inventory[] | undefined
  /** Tiles (image + name + price) or compact rows (name + price) */
  view: NewOrderView
}

// Same rule as before the redesign: no stock while stock colours are shown,
// or no stock left after open orders while the menu shows the stock.
// Sold-out products stay clickable.
const isProductSoldOut = (
  product: ProductWithVariations,
  openOrders: OrdersAndItemsV2,
) =>
  (product.show_stock_colors &&
    (product.stock == null || product.stock <= 0)) ||
  (product.show_stock_menu &&
    product.stock != null &&
    product.stock - getOpenOrdersCount(product.id, openOrders) <= 0)

const ProductsInCategory = (props: propsProductInCategory) => {
  const [currentProduct, setCurrentProduct] =
    useState<ProductWithVariations | null>(null)
  const [quantity, setQuantity] = useState<number>(1)
  const [productComment, setProductComment] = useState<string>('')
  const [selectedOption, setSelectedOption] = useState<Variation | null>(null)
  const [selectExtras, setSelectExtras] = useState<ProductExtra[]>([])
  const [currentPrice, setCurrentPrice] = useState<number>(0)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const handleExtraChange = (extra: ProductExtra, increment: boolean) => {
    setSelectExtras((prevExtras) => {
      const existingExtra = prevExtras.find((e) => e.id === extra.id)
      if (increment) {
        if (existingExtra) {
          return prevExtras.map((e) =>
            e.id === extra.id ? { ...e, quantity: (e.quantity || 0) + 1 } : e,
          )
        } else {
          return [...prevExtras, { ...extra, quantity: 1 }]
        }
      } else {
        if (existingExtra && (existingExtra.quantity ?? 0) > 1) {
          return prevExtras.map((e) =>
            e.id === extra.id ? { ...e, quantity: (e.quantity ?? 0) - 1 } : e,
          )
        } else {
          return prevExtras.filter((e) => e.id !== extra.id)
        }
      }
    })
  }

  // Check if users changes the quantity, extras, options if yes run useeffect to update price
  useEffect(() => {
    if (currentProduct === null) return
    const getCurrentPrice = () => {
      const orderItem: ProductOrder = {
        id: '0',
        product_id: currentProduct.id,
        quantity: quantity,
        comment: '',
        extras: selectExtras,
        option: selectedOption,
      }

      const finalPrice = calcSingleOrderItemPrice(orderItem, currentProduct)
      return finalPrice
    }

    // Update the current price whenever quantity, selectedOption, or selectExtras change
    setCurrentPrice(getCurrentPrice())
  }, [quantity, selectedOption, selectExtras, productComment, currentProduct])

  const compact = props.view === 'compact'

  return (
    <div
      className={cn(
        'grid grid-cols-2',
        compact
          ? 'gap-2 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]'
          : 'gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] sm:gap-3',
      )}
    >
      {props.products?.map((product) => {
        // Sum up the quantities of all cart lines of this product
        const inCartCount = props.dataOrderItems
          .filter((item) => item.product_id === product.id)
          .reduce((sum, item) => sum + item.quantity, 0)
        const isSoldOut = isProductSoldOut(product, props.openOrders)
        const price = `${centsToEuro(product.price)} €`
        const imageSrc =
          product.images && product.images.length > 0
            ? product.images[0]
            : imgPlaceHolder
        const onImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
          if (e.currentTarget.src !== imgPlaceHolder)
            e.currentTarget.src = imgPlaceHolder
        }
        return (
          <Popover key={product.id}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={`${product.name}, ${price}${isSoldOut ? ', ausverkauft' : ''}${inCartCount > 0 ? `, ${inCartCount} im Warenkorb` : ''}`}
                className={cn(
                  'bg-card text-card-foreground relative flex h-full w-full min-w-0 items-center border text-left shadow-sm transition',
                  'hover:border-foreground/20 focus-visible:ring-ring hover:shadow-md focus-visible:outline-none focus-visible:ring-2 active:scale-[0.98]',
                  compact
                    ? 'min-h-11 gap-2 rounded-lg py-1.5 pl-1.5 pr-3'
                    : 'min-h-[3.75rem] gap-2 rounded-xl p-2 sm:flex-col sm:items-stretch sm:gap-0 sm:overflow-hidden sm:p-0',
                  inCartCount > 0 &&
                    'border-amber-500 ring-1 ring-amber-500 hover:border-amber-500 dark:border-amber-500',
                  isSoldOut && 'bg-muted/50 shadow-none hover:shadow-none',
                )}
                onClick={() => {
                  setQuantity(1)
                  setProductComment('')
                  setSelectedOption(null)
                  setSelectExtras([])
                  setCurrentProduct(product)
                }}
              >
                {compact ? (
                  <>
                    <img
                      src={imageSrc}
                      alt=""
                      loading="lazy"
                      draggable={false}
                      onError={onImageError}
                      className={cn(
                        'bg-muted h-9 w-9 shrink-0 rounded-md object-cover',
                        isSoldOut && 'opacity-50 grayscale',
                      )}
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2">
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span
                          className={cn(
                            'hyphens-auto break-words text-sm font-medium leading-tight',
                            isSoldOut && 'text-muted-foreground',
                          )}
                        >
                          {product.name}
                        </span>
                        {isSoldOut && (
                          <span className="text-muted-foreground mt-0.5 text-[10px] font-semibold uppercase leading-none tracking-wide">
                            Ausverkauft
                          </span>
                        )}
                      </span>
                      <span
                        className={cn(
                          'shrink-0 text-sm font-bold tabular-nums',
                          isSoldOut && 'text-muted-foreground font-semibold',
                        )}
                      >
                        {price}
                      </span>
                    </span>
                    {inCartCount > 0 && (
                      <span className="ring-background absolute -right-1.5 -top-1.5 z-[1] flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-600 px-1 text-[11px] font-bold tabular-nums text-white shadow ring-2">
                        {inCartCount}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <img
                      src={imageSrc}
                      alt=""
                      loading="lazy"
                      draggable={false}
                      onError={onImageError}
                      className={cn(
                        'bg-muted h-10 w-10 shrink-0 rounded-lg object-cover',
                        'sm:aspect-[3/2] sm:h-auto sm:w-full sm:rounded-none',
                        isSoldOut && 'opacity-50 grayscale',
                      )}
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:justify-between sm:gap-1 sm:p-2.5">
                      <span
                        className={cn(
                          'hyphens-auto break-words text-sm font-medium leading-snug',
                          isSoldOut && 'text-muted-foreground',
                        )}
                      >
                        {product.name}
                      </span>
                      <span
                        className={cn(
                          'text-sm font-bold tabular-nums',
                          isSoldOut && 'text-muted-foreground font-semibold',
                        )}
                      >
                        {price}
                      </span>
                    </span>

                    {/* Number of this product in the cart */}
                    {inCartCount > 0 && (
                      <span className="ring-background absolute -right-2 -top-2 z-[1] flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-600 px-1.5 text-xs font-bold tabular-nums text-white shadow ring-2 sm:right-2 sm:top-2">
                        {inCartCount}
                      </span>
                    )}

                    {/* Sold out: small badge in a corner, tile stays readable */}
                    {isSoldOut && (
                      <span className="bg-background text-muted-foreground absolute -top-2 left-2 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none tracking-wide shadow-sm sm:left-2 sm:top-2">
                        Ausverkauft
                      </span>
                    )}
                  </>
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto min-w-[270px]">
              <div className="flex flex-col gap-1">
                <div className="flex w-full max-w-sm items-center justify-between">
                  <div className="flex w-full items-center justify-between">
                    <div className="flex min-w-0 flex-1 flex-col">
                      <Label className="truncate font-bold">
                        {product.name}
                      </Label>
                    </div>

                    {/* Plus and Minus Icons */}
                    <div className="flex select-none items-center">
                      <MinusCircleIcon
                        onClick={() => {
                          if (quantity > 1) {
                            setQuantity((prevQ) => prevQ - 1)
                          }
                        }}
                        className="ml-2 h-8 w-8 cursor-pointer"
                      />

                      <span className="mx-2">{quantity}</span>

                      <PlusCircleIcon
                        onClick={() => {
                          setQuantity((prevQ) => prevQ + 1)
                        }}
                        className="h-8 w-8 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Show How much is in Stock */}
                {product.stock != null && product.stock > 0 && (
                  <div className="flex justify-between">
                    <div>
                      <Label className="text-gray-400">Vorrätig:</Label>
                      <Label className="ml-1 select-none text-gray-400">
                        {product.stock -
                          getOpenOrdersCount(product.id, props.openOrders)}
                      </Label>
                    </div>

                    {/* <Label className="ml-1 select-none">
                      {
                        <span className="text-amber-600">
                          {getOpenOrdersCount(product.id, props.openOrders)}
                          <ClockIcon
                            className="delay-90 ml-1 inline-block h-4 w-4 animate-pulse stroke-[1px]"
                            size={60}
                          />
                        </span>
                      }
                    </Label> */}
                  </div>
                )}

                {/* Show How much is in Inventory */}
                <div className="flex justify-between">
                  <div>
                    {product.show_consumption &&
                      props.InventoryData &&
                      getInventoryCount(product, props.InventoryData).map(
                        (item) => (
                          <div key={item.name}>
                            <p>
                              {item.name}: {item.quantity} {item.unit}
                            </p>
                          </div>
                        ),
                      )}
                  </div>
                  {(!product.stock || product.stock <= 0) &&
                  product.show_consumption ? (
                    <Label className="ml-1 select-none">
                      {
                        <span className="text-amber-600">
                          {/* {getOpenOrdersCount(product.id, props.openOrders)}
                          <ClockIcon
                            className="delay-90 ml-1 inline-block h-4 w-4 animate-pulse stroke-[1px]"
                            size={60}
                          /> */}
                        </span>
                      }
                    </Label>
                  ) : null}
                </div>

                {/* Fields to Select Option and Extras */}
                {product.options.length > 0 && (
                  <div className="mt-4">
                    <Label className="font-bold">Variation</Label>
                    <Select
                      onValueChange={(value) => {
                        const option = JSON.parse(value) as Variation
                        setSelectedOption(option)
                      }}
                      value={
                        selectedOption
                          ? JSON.stringify(selectedOption)
                          : undefined
                      }
                    >
                      <SelectTrigger className="mt-1 w-full">
                        <SelectValue placeholder="Wähle eine Option" />
                      </SelectTrigger>
                      <SelectContent>
                        {product.options.map((option) => (
                          <SelectItem
                            key={option.id}
                            value={JSON.stringify(option)}
                          >
                            {option.name} ({centsToEuroString(option.price)}€)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Extras */}
                {product.extras.length > 0 && (
                  <div className="mt-4 select-none">
                    <Label className="font-bold">Extras</Label>
                    <div className="flex flex-col">
                      {/* Left Name and Price, Right + and - icon */}
                      {product.extras.map((extra) => (
                        <div
                          key={extra.id}
                          className="mt-2 flex items-center justify-between"
                        >
                          <Label>
                            {extra.name} ({centsToEuroString(extra.price)}€)
                          </Label>
                          <div className="flex items-center">
                            <MinusCircleIcon
                              onClick={() => {
                                if (
                                  (selectExtras.find((e) => e.id === extra.id)
                                    ?.quantity ?? 0) > 0
                                ) {
                                  handleExtraChange(extra, false)
                                }
                              }}
                              className="h-8 w-8 cursor-pointer"
                            />
                            <span className="mx-2">
                              {selectExtras.find((e) => e.id === extra.id)
                                ?.quantity || 0}
                            </span>
                            <PlusCircleIcon
                              onClick={() => {
                                handleExtraChange(extra, true)
                              }}
                              className="h-8 w-8 cursor-pointer"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Comment Field */}
                <Textarea
                  ref={inputRef}
                  placeholder="Kommentar"
                  className="mt-2"
                  value={productComment}
                  onChange={(e) => {
                    setProductComment(e.target.value)
                  }}
                  tabIndex={-1}
                />
                <PopoverClose asChild>
                  {/* Add to Cart */}
                  <Button
                    className="mt-2 w-full"
                    onClick={() => {
                      props.handleAddOrder(
                        product.id,
                        quantity,
                        productComment,
                        selectedOption,
                        selectExtras,
                      )
                      setQuantity(1)
                      setProductComment('')
                    }}
                  >
                    Hinzufügen ({centsToEuro(currentPrice)}€)
                    <ShoppingCartIcon className="ml-1 h-5 w-5" />
                  </Button>
                </PopoverClose>
                {/* Remove from Cart */}
                {props.dataOrderItems.some(
                  (item) => item.product_id === product.id,
                ) && (
                  <PopoverClose asChild>
                    <Button
                      variant="destructive"
                      className="mt-1 w-full"
                      onClick={() => {
                        props.handleRemoveProductFromCart(product.id)
                      }}
                    >
                      Entfernen
                      <TrashIcon className="ml-1 h-5 w-5" />
                    </Button>
                  </PopoverClose>
                )}
              </div>
            </PopoverContent>
          </Popover>
        )
      })}
    </div>
  )
}

export default ProductsInCategory
