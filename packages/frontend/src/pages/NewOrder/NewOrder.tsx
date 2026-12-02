import { queryClient } from '@/App'
import { DEFAULT_CATEGORY_COLORS } from '@/data/data'
import { getPrintMode, setPrintMode } from '@/data/printModeStore'
import {
  getStoredRevenueStream,
  setStoredRevenueStream,
} from '@/data/revenueStreamStore'
import {
  clearTableNumber,
  getTableNumber as getStoredTableNumber,
  setTableNumber as setStoredTableNumber,
} from '@/data/tableNumberStore'
import { getTableNumbers, useAppData } from '@/data/useAppData'
import { useInventory } from '@/data/useInventory'
import { useOrdersAndItemsQueryV2, useSingleOrder } from '@/data/useOrders'
import { usePrintersQuery } from '@/data/usePrinter'
import { useProductCategories } from '@/data/useProductCategories'
import { useProductsQuery } from '@/data/useProducts'
import {
  getDefaultRevenueStream,
  useRevenueStreamsQuery,
} from '@/data/useRevenueStreams.tsx'
import { useUser } from '@/data/useUser'
import {
  getEndOfDayToday,
  getStartOfDayToday,
} from '@/generalHelperFunctions/dateHelperFunctions'
import { ProductWithVariations } from '@/lib/customTypes'
import { supabase } from '@/services/supabase'
import { ArrowPathIcon } from '@heroicons/react/24/outline'
import { Loader2Icon, ShoppingCart } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { LoadingOverlay } from '@/components/LoadingOverlay'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/use-toast'

import CategorySidebar from './CategorySidebar'
import {
  CashPaymentDialog,
  StockWarningDialog,
  TerminalPaymentDialog,
} from './CheckoutDialogs'
import Filters from './Filters'
import OrderDetailsPage from './OrderDetailsPage'
import OrderFormFields from './OrderFormFields'
import OrderPriceSection from './OrderPriceSection'
import ProductCatalog from './ProductCatalog'
import {
  type GroupedProducts,
  type ProductOrder,
  buildCategoryColorMap,
  countProductsByCategory,
  editOrderItemsToCart,
  editOrderPriceState,
  formatCustomPriceInput,
  keepsPaymentMethodOnReset,
  shouldInitEditCart,
  toggleCategory,
} from './orderCartLogic'
import { useOrderCart } from './useOrderCart'
import { useOrderCheckout } from './useOrderCheckout'
import { useReceiptConfig } from './useReceiptConfig'
import { groupProductsToCategories } from './utilityFunctions/groupProductsToCategories'

// Cart types live in orderCartLogic.ts; re-exported for older imports
export type { GroupedProducts, ProductOrder }

// Cash register screen (/admin/new-order and /admin/new-order/edit/:orderId).
// Pure logic: orderCartLogic.ts, cart state: useOrderCart.ts,
// "Bezahlen" flow (dialogs, save, print): useOrderCheckout.ts.
const NewOrder = () => {
  const [paymentMethod, setPaymentMethod] = useState<string>('cash')
  // Abweichender Preis:
  const [customPrice, setCustomPrice] = useState<boolean>(false)
  // customPriceValue muss ein String sein, damit das Input Feld leer sein kann
  const [customPriceValue, setCustomPriceValue] = useState('')
  const [orderComment, setOrderComment] = useState<string>('')
  const [orderName, setOrderName] = useState<string>('')
  const [tableNumber, setTableNumber] = useState<string>('')
  const [printReceipt, setPrintReceipt] = useState<boolean>(getPrintMode())
  const [selectedRevenueStream, setSelectedRevenueStream] = useState<
    number | null
  >(() => {
    const stored = getStoredRevenueStream('register')
    return typeof stored === 'number' ? stored : null
  })

  // Add filter to NewOrder Page
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  // For Edit Order --- Get OrderId from URL
  const [orderIdEdit, setOrderIdEdit] = useState<string>()
  // -------------------------------------
  // Hooks
  const { orderId } = useParams()
  const { toast } = useToast()
  const navigate = useNavigate()
  const { user } = useUser()
  const isEditMode = orderId !== undefined
  // Edit mode never writes the form to sessionStorage, so the parked
  // new-order draft survives editing an order.
  const saveDraft = (key: string, value: string) => {
    if (!isEditMode) sessionStorage.setItem(key, value)
  }

  // Data & Mutate
  const { data: appData } = useAppData()
  const tableNumbers = useMemo(() => getTableNumbers(appData), [appData])
  const receiptConfig = useReceiptConfig(appData)
  const { data: revenueStreams } = useRevenueStreamsQuery(true)
  const { data: inventoryData } = useInventory()
  const { data: products, error } = useProductsQuery({
    searchTerm: '',
    ascending: true,
    only_advertisement_screen: false,
    paused: false,
  })
  const { data: products_filtered } = useProductsQuery({
    searchTerm: searchTerm,
    ascending: true,
    categories: selectedCategories,
    only_advertisement_screen: false,
    paused: false,
  })
  const { data: dataCategories } = useProductCategories()
  const { data: printers } = usePrintersQuery()

  const {
    dataOrderItems,
    setDataOrderItems,
    sumOrderPrice,
    handleAddOrder,
    handleDeleteOrderItem,
    handleRemoveProductFromCart,
    cartHasCafeCard,
  } = useOrderCart(products, !isEditMode)

  const colorMap = useMemo(
    () => buildCategoryColorMap(dataCategories, DEFAULT_CATEGORY_COLORS),
    [dataCategories],
  )

  const { data: openOrders } = useOrdersAndItemsQueryV2({
    statusList: ['waiting', 'processing', 'ready'],
    startDate: getStartOfDayToday().finalDateString,
    endDate: getEndOfDayToday().endOfDayString,
  })

  if (error) {
    toast({ title: 'Fehler beim Laden der Produkte! ❌' })
  }

  // Realtime for Inventory, Product changes. Other Realtime functions are in supabase.ts.
  // Subscribed once per mount and removed on unmount (not on every render).
  useEffect(() => {
    const inventoryChannel = supabase
      .channel('inventory-db-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'Inventory' },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['inventory'] })
        },
      )
      .subscribe()
    const productsChannel = supabase
      .channel('products-db-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'Products' },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['products'] })
        },
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(inventoryChannel)
      void supabase.removeChannel(productsChannel)
    }
  }, [])

  // Load Order from Database if Edit Order ---
  const { data: editData } = useSingleOrder({
    orderId: orderId ? Number(orderId) : undefined,
  })

  // Revenue Stream
  useEffect(() => {
    if (revenueStreams && selectedRevenueStream === null && !editData) {
      // Only set default if we're not editing and no revenue stream is selected
      const defaultStream = getDefaultRevenueStream(revenueStreams)
      if (defaultStream) {
        setSelectedRevenueStream(defaultStream.id)
      }
    }
  }, [revenueStreams, editData, selectedRevenueStream])

  // Load Data if Edit Order — exactly once per order id, after BOTH the order
  // and the products are loaded (a product refetch must not reset the cart,
  // and without products the recalculated sum would be 0).
  const editInitializedFor = useRef<string>()
  useEffect(() => {
    if (!orderId) {
      editInitializedFor.current = undefined
      return
    }
    if (
      !editData ||
      !products ||
      !shouldInitEditCart({
        orderId,
        loadedOrderId: editData.id,
        productsLoaded: true,
        initializedOrderId: editInitializedFor.current,
      })
    )
      return
    editInitializedFor.current = orderId

    setOrderComment(editData.comment ?? '')
    setOrderName(editData.customer_name ?? '')
    editData.payment_method && setPaymentMethod(editData.payment_method)
    setTableNumber(editData.table_number ?? '')
    editData.revenue_stream_id &&
      setSelectedRevenueStream(editData.revenue_stream_id)

    const orderItems = editOrderItemsToCart(editData.OrderItems)
    setDataOrderItems(orderItems)

    // If the stored price differs from the recalculated sum, it was a custom price
    const priceState = editOrderPriceState(orderItems, products, editData.price)
    setCustomPrice(priceState.customPrice)
    setCustomPriceValue(priceState.customPriceValue)
  }, [editData, products, orderId, setDataOrderItems])

  // Redirect to login if not user
  useEffect(() => {
    if (!user) {
      const timer = setTimeout(() => {
        navigate('/admin/login')
      }, 500) // 5000 milliseconds = 5 seconds

      return () => clearTimeout(timer) // Cleanup the timer if the component unmounts or user changes
    }
  }, [user, navigate])

  // Load the new-order draft (cart + form) from sessionStorage — once when
  // entering new-order mode, never in edit mode (the edit cart comes from the
  // DB and must not be overwritten, e.g. when products refetch).
  const draftRestored = useRef(false)
  useEffect(() => {
    if (orderId) {
      draftRestored.current = false
      return
    }
    if (draftRestored.current) return
    draftRestored.current = true

    const sessionData = sessionStorage.getItem('orderItems')
    setDataOrderItems(
      sessionData ? (JSON.parse(sessionData) as ProductOrder[]) : [],
    )
    setCustomPrice(false)
    setCustomPriceValue('')
    setOrderComment(sessionStorage.getItem('orderComment') ?? '')
    setOrderName(sessionStorage.getItem('orderName') ?? '')
    setTableNumber(getStoredTableNumber() || '')
    setPaymentMethod(sessionStorage.getItem('paymentMethod') || 'cash')
  }, [orderId, setDataOrderItems])

  // Load Selected Categories (view preference, both modes)
  useEffect(() => {
    const sessionSelectedCategories = sessionStorage.getItem(
      'selectedCategoriesNewOrder',
    )
    if (sessionSelectedCategories) {
      setSelectedCategories(JSON.parse(sessionSelectedCategories) as string[])
    }
  }, [])

  useEffect(() => {
    // Set orderIdEdit to orderId if it exists, otherwise set to undefined
    setOrderIdEdit(orderId || undefined)
  }, [orderId])

  // Count products per category (unfiltered) for the sidebar badges
  const productCountByCategory = countProductsByCategory(products)

  // Initialize a new object to group the products by category
  let groupedProducts_filtered: GroupedProducts | undefined = undefined
  if (dataCategories && products_filtered) {
    groupedProducts_filtered = groupProductsToCategories(
      dataCategories,
      products_filtered as ProductWithVariations[],
    )
  }

  const handleResetOrder = () => {
    // Clear Data
    setDataOrderItems([])
    setCustomPrice(false)
    setCustomPriceValue('')
    setOrderComment('')
    setOrderName('')
    const keepPaymentMethod = keepsPaymentMethodOnReset(paymentMethod)
    if (!keepPaymentMethod) setPaymentMethod('cash')
    setTableNumber('')
    clearTableNumber()

    saveDraft('orderItems', JSON.stringify([]))
    saveDraft('orderComment', '')
    saveDraft('orderName', '')
    saveDraft('paymentMethod', keepPaymentMethod ? paymentMethod : 'cash')
  }

  const checkout = useOrderCheckout({
    dataOrderItems,
    sumOrderPrice,
    products,
    openOrders,
    printers,
    receiptConfig,
    orderName,
    orderComment,
    paymentMethod,
    tableNumber,
    customPrice,
    customPriceValue,
    selectedRevenueStream,
    printReceipt,
    orderIdEdit,
    editOrderNumber:
      orderIdEdit && editData ? editData.order_number : undefined,
    handleResetOrder,
  })

  useEffect(() => {
    if (cartHasCafeCard && paymentMethod === 'cafe_card') {
      setPaymentMethod('cash')
      saveDraft('paymentMethod', 'cash')
      toast({
        title:
          'Bezahlung mit Café Karte nicht möglich, da eine Karte im Warenkorb ist',
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartHasCafeCard])

  const handleSetTableNumber = (value: string) => {
    if (value === 'none') {
      setTableNumber('')
      clearTableNumber()
      return
    }
    setTableNumber(value)
    setStoredTableNumber(value)
  }

  // Single-select category from sidebar. null => "Alle" (no filter)
  const handleSelectCategory = (category: string | null) => {
    const updated = category ? [category] : []
    setSelectedCategories(updated)
    sessionStorage.setItem(
      'selectedCategoriesNewOrder',
      JSON.stringify(updated),
    )
  }

  // Handle CheckboxChange for Filter (popover on narrow screens)
  const handleCheckboxChange = (
    type: string,
    checked: string | boolean,
    value: string,
  ) => {
    if (type === 'category') {
      setSelectedCategories(() => {
        const updated = toggleCategory(selectedCategories, checked, value)
        sessionStorage.setItem(
          'selectedCategoriesNewOrder',
          JSON.stringify(updated),
        )
        return updated
      })
    }
  }

  return (
    <div className="select-none">
      <LoadingOverlay
        isLoading={checkout.isSaving}
        message="Bestellung wird gespeichert..."
      />

      <div className="md:flex md:gap-4">
        <CategorySidebar
          totalProductCount={products?.length ?? 0}
          dataCategories={dataCategories}
          productCountByCategory={productCountByCategory}
          colorMap={colorMap}
          selectedCategories={selectedCategories}
          onSelectCategory={handleSelectCategory}
        />

        {/* Main column */}
        <div className="min-w-0 flex-1">
          <div className="header bg-background sticky top-0 z-10 flex items-center pb-1 pt-2">
            <Input
              className="w-[100%]"
              placeholder="Produkt suchen"
              onChange={(e) => {
                setSearchTerm(e.target.value)
              }}
            />
            {/* Filter popover only on narrow screens — sidebar replaces it on tablet+ */}
            <div className="md:hidden">
              <Filters
                handleCheckboxChange={handleCheckboxChange}
                selectedCategories={selectedCategories}
              />
            </div>
          </div>

          {/* Shopping Cart Icon */}
          <div className="sticky top-16 z-30 float-right -mt-12 mr-4">
            <OrderDetailsPage
              dataOrderItems={dataOrderItems}
              handleDeleteOrderItem={handleDeleteOrderItem}
              products={products || []}
              sumOrderPrice={sumOrderPrice}
              onlyCart={true}
            />
          </div>

          {/* Category and Product */}
          <ProductCatalog
            groupedProducts={groupedProducts_filtered}
            colorMap={colorMap}
            dataOrderItems={dataOrderItems}
            handleAddOrder={handleAddOrder}
            handleRemoveProductFromCart={handleRemoveProductFromCart}
            InventoryData={inventoryData}
            openOrders={openOrders ?? []}
          />

          <div className="flex flex-col">
            <OrderFormFields
              orderComment={orderComment}
              onOrderCommentChange={(value) => {
                setOrderComment(value)
                saveDraft('orderComment', value)
              }}
              orderName={orderName}
              onOrderNameChange={(value) => {
                setOrderName(value)
                saveDraft('orderName', value)
              }}
              tableNumber={tableNumber}
              tableNumbers={tableNumbers}
              onTableNumberChange={handleSetTableNumber}
              paymentMethod={paymentMethod}
              onPaymentMethodChange={(method) => {
                setPaymentMethod(method)
                saveDraft('paymentMethod', method)
              }}
              cartHasCafeCard={cartHasCafeCard}
              revenueStreams={revenueStreams}
              selectedRevenueStream={selectedRevenueStream}
              onRevenueStreamChange={(value) => {
                const next = Number(value)
                setSelectedRevenueStream(next)
                setStoredRevenueStream('register', next)
              }}
            />

            <OrderPriceSection
              dataOrderItems={dataOrderItems}
              handleDeleteOrderItem={handleDeleteOrderItem}
              products={products || []}
              sumOrderPrice={sumOrderPrice}
              printReceipt={printReceipt}
              onTogglePrintReceipt={() => {
                setPrintReceipt(!printReceipt)
                setPrintMode(!printReceipt)
              }}
              customPrice={customPrice}
              onToggleCustomPrice={() => {
                setCustomPrice(!customPrice)
              }}
              customPriceValue={customPriceValue}
              onCustomPriceInput={(value) =>
                setCustomPriceValue(formatCustomPriceInput(value))
              }
            />

            <StockWarningDialog
              open={checkout.showStockWarningDialog}
              onOpenChange={checkout.setShowStockWarningDialog}
              stockWarnings={checkout.stockWarnings}
              onConfirm={checkout.handleStockWarningConfirm}
            />

            <CashPaymentDialog
              open={checkout.showCashDialog}
              onOpenChange={checkout.setShowCashDialog}
              orderPrice={checkout.pendingOrderData?.orderPrice ?? 0}
              cashGiven={checkout.cashGiven}
              setCashGiven={checkout.setCashGiven}
              onConfirm={checkout.handleCashConfirm}
            />

            <TerminalPaymentDialog
              open={checkout.showTerminalDialog}
              orderPrice={checkout.pendingOrderData?.orderPrice ?? 0}
              terminalLoading={checkout.terminalLoading}
              onCancel={checkout.handleTerminalCancel}
              onConfirm={checkout.handleTerminalConfirm}
            />

            {/* Send & Reset Button */}
            <div className="flex justify-between">
              <Button
                className="mb-4 mt-2 w-min bg-amber-600"
                disabled={dataOrderItems.length === 0}
                onClick={checkout.handleSubmitOrder}
              >
                {checkout.isSaving ? (
                  <Loader2Icon className="h-8 w-8 animate-spin" />
                ) : (
                  'Bezahlen'
                )}{' '}
                <ShoppingCart className="ml-1 h-4 w-4"></ShoppingCart>
              </Button>

              <Button
                className=" ml-2 mt-2 w-min bg-amber-600"
                onClick={() => {
                  handleResetOrder()
                }}
              >
                Reset
                <ArrowPathIcon className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NewOrder
