import {
  type OrdersAndItemsV2,
  useDeleteOrderMutation,
  useSaveOrderItemsMutation,
  useSaveOrderMutation,
} from '@/data/useOrders'
import { type Printer } from '@/data/usePrinter'
import { type Product } from '@/data/useProducts'
import { useUser } from '@/data/useUser'
import { centsToEuro } from '@/generalHelperFunctions/currencyHelperFunction'
import { currentDateAndTime } from '@/generalHelperFunctions/dateHelperFunctions'
import { supabase } from '@/services/supabase'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useToast } from '@/components/ui/use-toast'

import {
  type PendingOrderData,
  type ProductOrder,
  type StockWarning,
  buildOrderItemsPayload,
  buildOrderPayload,
  buildPrintOrderItems,
  buildTerminalCheckoutBody,
  findStockWarnings,
  resolveOrderPrice,
} from './orderCartLogic'
import { useReceiptConfig } from './useReceiptConfig'
import {
  getProductIds,
  getUniqueCategories,
} from './utilityFunctions/handleOrder'
import { runPrintReceipt } from './utilityFunctions/runPrintReceipt'

type UseOrderCheckoutProps = {
  dataOrderItems: ProductOrder[]
  sumOrderPrice: number
  products: Product[] | undefined
  openOrders: OrdersAndItemsV2 | undefined
  printers: Printer[] | undefined
  receiptConfig: ReturnType<typeof useReceiptConfig>
  // Order form
  orderName: string
  orderComment: string
  paymentMethod: string
  tableNumber: string
  customPrice: boolean
  customPriceValue: string
  selectedRevenueStream: number | null
  printReceipt: boolean
  // Edit order: the old order is deleted after the new one is fully saved
  orderIdEdit: string | undefined
  editOrderNumber: string | undefined
  /** Clears the order form; runs only after Order + OrderItems were saved */
  handleResetOrder: () => void
}

/**
 * "Bezahlen" flow: stock check -> payment dialog (cash / SumUp terminal) or
 * direct commit -> save Order + OrderItems -> print receipt, reset the form.
 * On a failed save the cart is kept (and a half-saved new Order is rolled
 * back), so the cashier can simply press "Bezahlen" again.
 */
export const useOrderCheckout = ({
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
  editOrderNumber,
  handleResetOrder,
}: UseOrderCheckoutProps) => {
  const { toast } = useToast()
  const navigate = useNavigate()
  const { access_token } = useUser()
  const { ip, port, orgName, orgLogo, menuLink } = receiptConfig

  // Payment dialogs
  const [showCashDialog, setShowCashDialog] = useState(false)
  const [showTerminalDialog, setShowTerminalDialog] = useState(false)
  const [showStockWarningDialog, setShowStockWarningDialog] = useState(false)
  const [stockWarnings, setStockWarnings] = useState<StockWarning[]>([])
  const [cashGiven, setCashGiven] = useState('')
  const [terminalLoading, setTerminalLoading] = useState(false)
  // Holds computed order data while waiting for confirmation
  const [pendingOrderData, setPendingOrderData] =
    useState<PendingOrderData | null>(null)
  const [loadingPrint, setLoadingPrint] = useState(false)
  // True from commit until Order + OrderItems are saved (or failed). Blocks a
  // second commit, since the cart now stays filled while saving.
  const [committing, setCommitting] = useState(false)

  const { mutate: deleteOrder } = useDeleteOrderMutation()
  // Save Order
  const { mutate: saveOrder, isPending: loadingOrder } = useSaveOrderMutation()
  // Save OrderItems
  const { mutate: saveOrderItems, isPending: loadingOrderItems } =
    useSaveOrderItemsMutation()

  const printOrderReceipt = (
    orderPrice: number,
    orderNumber: string,
    orderItems: ReturnType<typeof buildPrintOrderItems>,
  ) => {
    setLoadingPrint(true)
    runPrintReceipt({
      printers,
      payment_method: paymentMethod,
      ip,
      port,
      access_token: access_token ?? '',
      sumPriceOrder: centsToEuro(orderPrice),
      time: currentDateAndTime(),
      orderNumber,
      orderItems,
      organisation_name: orgName,
      organisation_logo: orgLogo,
      menu_link: menuLink,
    })
      .then(() => setLoadingPrint(false))
      .catch(() => {
        setLoadingPrint(false)
        toast({
          title: 'Keine Verbindung zum Server (Drucker/Audio)',
          duration: 2000,
        })
      })
  }

  // Shared: actually save the order + items to DB after payment is confirmed
  const commitOrder = (orderPrice: number) => {
    if (committing) return
    setCommitting(true)

    const uniqueCategories = getUniqueCategories(dataOrderItems, products || [])
    const uniqueProducts = getProductIds(dataOrderItems)

    const printItems = buildPrintOrderItems(dataOrderItems, products)

    const failSave = (description?: string) => {
      setCommitting(false)
      // Cart and form stay as they are, so the save can be retried. The
      // terminal was already paid: reopen its dialog so "Zahlung bestätigt"
      // retries only the save instead of charging the card again.
      if (paymentMethod === 'terminal') setShowTerminalDialog(true)
      toast({
        title: 'Bestellung konnte nicht gespeichert werden! ❌',
        description,
      })
    }

    const orderData = buildOrderPayload({
      orderName,
      orderComment,
      paymentMethod,
      orderPrice,
      uniqueCategories,
      uniqueProducts,
      tableNumber,
      customPrice,
      selectedRevenueStream,
      editOrderNumber,
    })

    saveOrder(orderData, {
      onSuccess: (order) => {
        const order_id = order[0]?.id
        const assignedOrderNumber = order[0]?.order_number ?? ''
        if (!order_id) {
          failSave()
          return
        }

        saveOrderItems(
          buildOrderItemsPayload(dataOrderItems, products, order_id),
          {
            onSuccess: () => {
              // Only now is the order complete: replace the edited order,
              // print, clear the form and leave the edit screen.
              if (orderIdEdit) deleteOrder(parseInt(orderIdEdit))
              // Printed after the DB insert so we have the assigned number
              if (printReceipt) {
                printOrderReceipt(orderPrice, assignedOrderNumber, printItems)
              }
              toast({
                title: 'Bestellnummer: ' + assignedOrderNumber + '! ✅',
                duration: 2000,
              })
              setCommitting(false)
              handleResetOrder()
              navigate('/admin/new-order')
              // Cafe Cards are minted once the order is marked "finished"
              // (see OrderStatusSelect.tsx / ReadyForPickup.tsx), not here.
            },
            onError: (error) => {
              // Roll back the Order row without items, so a retry doesn't
              // leave a duplicate (in edit mode the old order is untouched)
              deleteOrder(order_id)
              failSave(error.message)
            },
          },
        )
      },
      onError: (error) => failSave(error.message),
    })
  }

  /** Toast + false if "abweichender Preis" is on but no valid price entered */
  const checkCustomPrice = () => {
    if (
      resolveOrderPrice(customPrice, customPriceValue, sumOrderPrice) !== null
    )
      return true
    toast({ title: 'Bitte einen Preis eingeben ❌' })
    return false
  }

  // "Bezahlen" button clicked — open the appropriate dialog
  const handleSubmitOrder = () => {
    if (committing) return
    if (!checkCustomPrice()) return

    // Check stock availability and warn if issues found
    if (products && openOrders) {
      const warnings = findStockWarnings(dataOrderItems, products, openOrders)
      if (warnings.length > 0) {
        setStockWarnings(warnings)
        setShowStockWarningDialog(true)
        return
      }
    }

    proceedWithOrder()
  }

  /** Continue with the order after stock check (or after user confirms warning) */
  const proceedWithOrder = () => {
    const orderPrice = resolveOrderPrice(
      customPrice,
      customPriceValue,
      sumOrderPrice,
    )
    if (orderPrice === null) {
      checkCustomPrice()
      return
    }
    setPendingOrderData({
      orderPrice,
      uniqueCategories: getUniqueCategories(dataOrderItems, products || []),
      uniqueProducts: getProductIds(dataOrderItems),
    })

    if (paymentMethod === 'cash') {
      setCashGiven('')
      setShowCashDialog(true)
    } else if (paymentMethod === 'terminal') {
      if (orderPrice < 100) {
        toast({
          title: 'Mindestbestellwert: 1,00 € ❌',
          description:
            'Terminal-Zahlungen erfordern einen Mindestbetrag von 1,00 €.',
        })
        setPendingOrderData(null)
        return
      }
      setTerminalLoading(true)
      setShowTerminalDialog(true)
      void supabase.functions
        .invoke('sumup-terminal-checkout', {
          body: buildTerminalCheckoutBody(
            dataOrderItems,
            customPrice,
            orderPrice,
          ),
        })
        .then(({ error: fnError }: { error: Error | null }) => {
          setTerminalLoading(false)
          if (fnError) {
            setShowTerminalDialog(false)
            toast({
              title: 'Terminal-Zahlung fehlgeschlagen ❌',
              description: fnError.message,
            })
          }
        })
    } else {
      // All other methods (paypal, cafe_card, free_drink): commit immediately
      commitOrder(orderPrice)
    }
  }

  const handleStockWarningConfirm = () => {
    setShowStockWarningDialog(false)
    proceedWithOrder()
  }

  const handleCashConfirm = () => {
    if (!pendingOrderData) return
    setShowCashDialog(false)
    commitOrder(pendingOrderData.orderPrice)
    setCashGiven('')
  }

  const handleTerminalConfirm = () => {
    if (!pendingOrderData) return
    setShowTerminalDialog(false)
    commitOrder(pendingOrderData.orderPrice)
  }

  const handleTerminalCancel = () => {
    setShowTerminalDialog(false)
    setTerminalLoading(false)
    setPendingOrderData(null)
  }

  return {
    isSaving: committing || loadingOrder || loadingOrderItems || loadingPrint,
    handleSubmitOrder,
    pendingOrderData,
    // Stock warning dialog
    showStockWarningDialog,
    setShowStockWarningDialog,
    stockWarnings,
    handleStockWarningConfirm,
    // Cash dialog
    showCashDialog,
    setShowCashDialog,
    cashGiven,
    setCashGiven,
    handleCashConfirm,
    // Terminal dialog
    showTerminalDialog,
    terminalLoading,
    handleTerminalConfirm,
    handleTerminalCancel,
  }
}
