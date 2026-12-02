import { queryClient } from '@/App'
import { DEFAULT_CATEGORY_COLORS } from '@/data/data'
import {
  type NewOrderView,
  getNewOrderView,
  setNewOrderView,
} from '@/data/newOrderViewStore'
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
import { centsToEuro } from '@/generalHelperFunctions/currencyHelperFunction'
import {
  getEndOfDayToday,
  getStartOfDayToday,
} from '@/generalHelperFunctions/dateHelperFunctions'
import { ProductWithVariations } from '@/lib/customTypes'
import { cn } from '@/lib/utils'
import { supabase } from '@/services/supabase'
import {
  ChevronRight,
  LayoutGrid,
  List,
  Search,
  ShoppingBag,
} from 'lucide-react'
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react'
import { useMediaQuery } from 'react-responsive'
import { useNavigate, useParams } from 'react-router-dom'

import { LoadingOverlay } from '@/components/LoadingOverlay'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { useToast } from '@/components/ui/use-toast'

import CartContents from './CartContents'
import CategorySidebar, { CategoryChipBar } from './CategorySidebar'
import {
  CashPaymentDialog,
  StockWarningDialog,
  TerminalPaymentDialog,
} from './CheckoutDialogs'
import CheckoutPanel from './CheckoutPanel'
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
} from './orderCartLogic'
import { useOrderCart } from './useOrderCart'
import { useOrderCheckout } from './useOrderCheckout'
import { useReceiptConfig } from './useReceiptConfig'
import { groupProductsToCategories } from './utilityFunctions/groupProductsToCategories'
import { getShoppingCartCount } from './utilityFunctions/handleOrder'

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

  // Cart column on lg+, bottom bar + sheet below
  const isDesktop = useMediaQuery({ query: '(min-width: 1024px)' })
  const [cartSheetOpen, setCartSheetOpen] = useState(false)
  // Tiles or compact rows, remembered per device
  const [view, setView] = useState<NewOrderView>(getNewOrderView)
  const changeView = (next: NewOrderView) => {
    setView(next)
    setNewOrderView(next)
  }
  const cartItemCount = getShoppingCartCount(dataOrderItems)

  // Height of the Navigation.tsx scroll container (admin pages scroll inside
  // it, not the window) -> --neworder-h for the sticky sidebar / cart column.
  const rootRef = useRef<HTMLDivElement>(null)
  const [viewportHeight, setViewportHeight] = useState<number>()
  useEffect(() => {
    const scroller = rootRef.current?.parentElement
    if (!scroller) return
    const measure = () => setViewportHeight(scroller.clientHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(scroller)
    return () => observer.disconnect()
  }, [])

  const categoryNavProps = {
    totalProductCount: products?.length ?? 0,
    dataCategories,
    productCountByCategory,
    colorMap,
    selectedCategories,
    onSelectCategory: handleSelectCategory,
  }

  const checkoutPanel = (
    <CheckoutPanel
      itemCount={cartItemCount}
      sumOrderPrice={sumOrderPrice}
      isEditMode={isEditMode}
      isSaving={checkout.isSaving}
      payDisabled={dataOrderItems.length === 0}
      onPay={checkout.handleSubmitOrder}
      onReset={handleResetOrder}
      cart={
        <CartContents
          dataOrderItems={dataOrderItems}
          handleDeleteOrderItem={handleDeleteOrderItem}
          products={products || []}
        />
      }
      details={
        <>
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
        </>
      }
    />
  )

  return (
    <div
      ref={rootRef}
      className="select-none"
      style={
        viewportHeight
          ? ({ '--neworder-h': `${viewportHeight}px` } as CSSProperties)
          : undefined
      }
    >
      <LoadingOverlay
        isLoading={checkout.isSaving}
        message="Bestellung wird gespeichert..."
      />

      <div className="md:flex md:gap-5 xl:gap-6">
        <CategorySidebar {...categoryNavProps} />

        {/* Main column */}
        <div className="flex min-h-[var(--neworder-h,auto)] min-w-0 flex-1 flex-col">
          <div className="bg-background sticky top-0 z-20 pt-2">
            <div className="flex items-center gap-2 pb-2">
              <div className="relative min-w-0 flex-1">
                <Search className="text-muted-foreground pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                <Input
                  className="h-12 rounded-xl pl-9"
                  placeholder="Produkt suchen"
                  type="search"
                  onChange={(e) => {
                    setSearchTerm(e.target.value)
                  }}
                />
              </div>
              {/* View toggle: tiles / compact */}
              <div
                role="group"
                aria-label="Ansicht"
                className="bg-muted flex shrink-0 items-center gap-0.5 rounded-xl p-0.5"
              >
                {(
                  [
                    { value: 'tiles', label: 'Kacheln', Icon: LayoutGrid },
                    { value: 'compact', label: 'Kompakt', Icon: List },
                  ] as const
                ).map(({ value, label, Icon }) => (
                  <button
                    key={value}
                    type="button"
                    title={label}
                    aria-label={label}
                    aria-pressed={view === value}
                    onClick={() => changeView(value)}
                    className={cn(
                      'flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors',
                      view === value
                        ? 'bg-background text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden xl:inline">{label}</span>
                  </button>
                ))}
              </div>
            </div>
            <CategoryChipBar {...categoryNavProps} />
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
            view={view}
          />

          {/* Phone/tablet: sticky cart bar above the bottom navigation */}
          {!isDesktop && cartItemCount > 0 && (
            <div className="sticky bottom-0 z-20 mt-auto pb-2 pt-1">
              <button
                type="button"
                onClick={() => setCartSheetOpen(true)}
                className="flex h-14 w-full items-center gap-3 rounded-2xl bg-amber-600 px-4 text-left text-white shadow-lg shadow-black/20 transition hover:bg-amber-700 active:scale-[0.99]"
              >
                <span className="relative">
                  <ShoppingBag className="h-6 w-6" />
                  <span className="absolute -right-2 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold tabular-nums text-amber-700">
                    {cartItemCount}
                  </span>
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {cartItemCount} Artikel ·{' '}
                  <span className="text-base font-bold tabular-nums">
                    {centsToEuro(sumOrderPrice)} €
                  </span>
                </span>
                <span className="flex items-center text-sm font-semibold">
                  Warenkorb
                  <ChevronRight className="ml-0.5 h-5 w-5" />
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Desktop/tablet (lg+): permanent cart column */}
        {isDesktop && (
          <aside className="w-80 shrink-0 xl:w-96">
            <div className="bg-card sticky top-2 mt-2 h-[calc(var(--neworder-h,100vh)-1.5rem)] overflow-hidden rounded-2xl border shadow-sm">
              {checkoutPanel}
            </div>
          </aside>
        )}
      </div>

      {/* Phone/tablet: cart + checkout in a bottom sheet */}
      <Sheet
        open={!isDesktop && cartSheetOpen && cartItemCount > 0}
        onOpenChange={setCartSheetOpen}
      >
        <SheetContent
          side="bottom"
          className="flex h-[88svh] flex-col gap-0 rounded-t-2xl p-0"
          aria-describedby={undefined}
        >
          <SheetTitle className="sr-only">Warenkorb</SheetTitle>
          {checkoutPanel}
        </SheetContent>
      </Sheet>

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
    </div>
  )
}

export default NewOrder
