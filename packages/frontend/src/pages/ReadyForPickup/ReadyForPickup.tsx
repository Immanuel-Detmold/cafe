// import { queryClient } from '@/App'
import { broadcastPickupCall } from '@/data/pickupScreenChannel'
import {
  getServerIp,
  getTableNumberVisible,
  useAppData,
} from '@/data/useAppData'
import {
  buildCafeCardInsertsFromOrderItems,
  useCreateCafeCards,
} from '@/data/useCafeCard'
import {
  useChangeInventoryItemQuantity,
  useInventory,
} from '@/data/useInventory'
import {
  OrderItem,
  useChageOrderStatusMutationV2,
  useOrderAndItemsQuery,
} from '@/data/useOrders'
import { OrderStatus } from '@/data/useOrders'
import { useProductsQuery } from '@/data/useProducts'
import { announce, getTtsSettings, pickupText } from '@/data/useTts'
import { useUser } from '@/data/useUser'
import { getAllConsumptions } from '@/generalHelperFunctions/consumptionHelper'
import { supabase } from '@/services/supabase'
// import { supabase } from '@/services/supabase'
import { PopoverClose } from '@radix-ui/react-popover'
import { useQueryClient } from '@tanstack/react-query'
import { CheckIcon, Loader2Icon, Undo2Icon, Volume2Icon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { LoadingOverlay } from '@/components/LoadingOverlay'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { ToastAction } from '@/components/ui/toast'
import { useToast } from '@/components/ui/use-toast'

import InProcessPage from './InProcess'
import {
  PickupAmbient,
  PickupCallOverlay,
  PickupEmptyState,
  ScreenHeader,
  StaffEmptyState,
  StaffHeader,
} from './PickupChrome'
import { PickupOrder, PickupOrderCard } from './PickupOrderCard'
import './pickup.css'
import { MIN_ITEMS_CARD_WIDTH } from './pickupLayout'
import { useCardFit } from './useCardFit'
import {
  PICKUP_UNDO_MS,
  createNotYetFinishedCheck,
  useDelayedPickup,
} from './useDelayedPickup'
import { useFlyIn } from './useFlyIn'
import { useFreshIds } from './useFreshIds'
import { usePickupCalls } from './usePickupCalls'

// Current status of one order (double-booking guard before "Abgeholt")
const notYetFinished = createNotYetFinishedCheck(async (orderId) => {
  const { data, error } = await supabase
    .from('Orders')
    .select('status')
    .eq('id', orderId)
    .maybeSingle()
  if (error) throw error
  return data?.status ?? null
})

const ReadyForPickup = ({
  hideTableNumber,
  variant = hideTableNumber ? 'screen' : 'staff',
}: {
  hideTableNumber: boolean
  /** 'screen' = public TV display (/screen), 'staff' = /admin/ready-for-pickup */
  variant?: 'screen' | 'staff'
}) => {
  // States
  const [clickedButton, setClickedButton] = useState('finished')
  // Which card shows the spinner (presentation only)
  const [activeOrderId, setActiveOrderId] = useState<number | null>(null)
  const [announcingOrderId, setAnnouncingOrderId] = useState<number | null>(
    null,
  )
  const [loadingStock, setLoadingStock] = useState(false)

  // States for audio
  const [isLoading, setIsLoading] = useState(false)
  const { access_token } = useUser()
  const [ip, setIp] = useState('')
  // const [port, setPort] = useState('')

  // Mini Functions
  const { toast } = useToast()

  // Data
  const { data: readyOrders } = useOrderAndItemsQuery(['ready'])
  const { data: productsData } = useProductsQuery({
    searchTerm: '',
    ascending: true,
  })
  const { data: inventory } = useInventory()
  const { data: appData } = useAppData()
  const tableNumberVisible = getTableNumberVisible(appData)

  // Mutations
  const { mutate: changeStatus, isPending } = useChageOrderStatusMutationV2()
  const { mutate: changeInventory, isPending: isPendingInventory } =
    useChangeInventoryItemQuantity()
  const { mutate: createCafeCards } = useCreateCafeCards()

  const handleStatusUpdate = (
    orderId: number,
    status: OrderStatus,
    orderItem: OrderItem[] | null,
    onFailed?: () => void,
  ) => {
    if (status === 'finished' && productsData && inventory && orderItem) {
      const consumptions = getAllConsumptions(orderItem, productsData)
      changeInventory({ consumption: consumptions, inventory })

      // Mint Cafe Cards for any cafe-card products in this order
      const cafeCardInserts = buildCafeCardInsertsFromOrderItems(
        orderItem,
        productsData,
        orderId,
      )
      if (cafeCardInserts.length > 0) {
        createCafeCards(cafeCardInserts, {
          onError: () => {
            toast({ title: 'Café-Karte konnte nicht angelegt werden! ❌' })
          },
        })
      }

      // Update Stock for each product
      setLoadingStock(true)
      orderItem.forEach(async (orderItem) => {
        const product = productsData.find(
          (product) => product.id === orderItem.product_id,
        )
        if (
          product &&
          product.stock !== null &&
          product.stock > 0 &&
          orderItem.quantity !== null
        ) {
          await supabase.rpc('update_product_stock', {
            product_id: product.id,
            quantity: -orderItem.quantity,
          })
        }
      })
      setLoadingStock(false)
    }

    changeStatus(
      { newStatus: status, orderId: orderId },
      {
        onSuccess: () => {
          if (status === 'finished') {
            toast({ title: 'Bestellung Abgeschlossen ✅', duration: 650 })
          }
          if (status === 'processing') {
            toast({
              title: 'Bestellung zurück in Bearbeitung ✅',
              duration: 650,
            })
          }
        },
        onError: () => {
          toast({ title: 'Fehler Status Update! ❌' })
          onFailed?.()
        },
      },
    )
  }

  // Send Audio
  const handleSendText = async (order_number: string) => {
    setIsLoading(true) // Start loading
    // Show the number on /screen while it is announced (never blocks the audio)
    void broadcastPickupCall(order_number)
    try {
      await announce({
        ip,
        accessToken: access_token ?? '',
        ...getTtsSettings(appData),
        text: pickupText(order_number),
        kind: 'pickup',
        orderNumber: parseInt(order_number, 10) || undefined,
      })
      toast({ title: 'Ansage abgespielt ✅', duration: 2000 })
    } catch (error) {
      toast({ title: `Ansage fehlgeschlagen: ${(error as Error).message} ❌` })
    } finally {
      setIsLoading(false)
    }
  }

  // Use Effect
  useEffect(() => {
    const serverIpData = appData?.find((item) => item.key === 'server_ip')

    if (serverIpData) {
      setIp(getServerIp(serverIpData.value))
    }
  }, [appData])

  // Presentation
  const isScreen = variant === 'screen'
  const savingAny = isPending || isPendingInventory || loadingStock
  // Staff "Abgeholt" is written after PICKUP_UNDO_MS (undo via toast). Its
  // save must not block the screen with the overlay, so only show it there
  // for "In Bearbeitung".
  const showOverlay = isScreen
    ? savingAny
    : savingAny && clickedButton === 'processing'
  const readyIds = readyOrders?.map((order) => order.id)
  const freshIds = useFreshIds(readyIds)
  // /screen only: call-out overlay + fly-in from the "In Zubereitung" column
  const call = usePickupCalls(isScreen)
  const chipRects = useRef(new Map<number, DOMRect>())
  const registerCard = useFlyIn(isScreen ? readyIds : undefined, chipRects)
  const count = readyOrders?.length
  const cardAreaRef = useRef<HTMLElement>(null)
  const fit = useCardFit(cardAreaRef, count ?? 0, isScreen)

  // Staff only: delayed "Abgeholt" with "Rückgängig" (the handler has no undo)
  const queryClient = useQueryClient()
  const pickupToasts = useRef(new Map<number, () => void>())
  const pickups = useDelayedPickup<PickupOrder>({
    // Undo is over: close its toast even if hovering paused the timer
    onStart: (orderId) => {
      pickupToasts.current.get(orderId)?.()
      pickupToasts.current.delete(orderId)
    },
    // Already finished elsewhere (other device, /screen): never deduct twice
    shouldCommit: notYetFinished,
    onSkip: (_orderId, order) => {
      toast({
        title: `Bestellung #${order.order_number} war schon abgeschlossen ✅`,
        duration: 2000,
      })
      void queryClient.invalidateQueries({ queryKey: ['ordersAndItems'] })
    },
    commit: (orderId, order) => {
      setClickedButton('finished')
      handleStatusUpdate(orderId, 'finished', order.OrderItems, () =>
        pickups.release(orderId),
      )
    },
  })
  // Committed orders stay hidden until the refetch drops them
  useEffect(() => {
    if (readyOrders) pickups.forgetMissing(readyOrders.map((order) => order.id))
  }, [readyOrders, pickups])
  const staffOrders = readyOrders?.filter(
    (order) => !pickups.isHidden(order.id),
  )

  const schedulePickup = (order: PickupOrder) => {
    if (!pickups.schedule(order.id, order)) return
    const { dismiss } = toast({
      title: `Bestellung #${order.order_number} abgeholt`,
      duration: PICKUP_UNDO_MS,
      action: (
        <ToastAction
          altText="Abholung rückgängig machen"
          onClick={() => {
            pickupToasts.current.delete(order.id)
            pickups.undo(order.id)
          }}
        >
          Rückgängig
        </ToastAction>
      ),
    })
    pickupToasts.current.set(order.id, dismiss)
  }

  const finishOrder = (order: PickupOrder) => {
    setClickedButton('finished')
    setActiveOrderId(order.id)
    handleStatusUpdate(order.id, 'finished', order.OrderItems)
  }

  const backToProcessing = (order: PickupOrder) => {
    setClickedButton('processing')
    setActiveOrderId(order.id)
    handleStatusUpdate(order.id, 'processing', order.OrderItems)
  }

  const announceOrder = async (order: PickupOrder) => {
    setAnnouncingOrderId(order.id)
    await handleSendText(order.order_number)
  }

  const finishLabel = (order: PickupOrder) =>
    savingAny && clickedButton === 'finished' && activeOrderId === order.id ? (
      <Loader2Icon className="h-6 w-6 animate-spin" />
    ) : (
      <>
        <CheckIcon className="h-6 w-6" strokeWidth={2.5} />
        Abgeholt
      </>
    )

  const processingLabel = (order: PickupOrder) =>
    isPending &&
    clickedButton === 'processing' &&
    activeOrderId === order.id ? (
      <Loader2Icon className="h-5 w-5 animate-spin" />
    ) : (
      <>
        <Undo2Icon className="h-5 w-5" />
        In Bearbeitung
      </>
    )

  const announceLabel = (order: PickupOrder) =>
    isLoading && announcingOrderId === order.id ? (
      <Loader2Icon className="h-5 w-5 animate-spin" />
    ) : (
      <>
        <Volume2Icon className="h-5 w-5" />
        Aufrufen
      </>
    )

  const overlay = (
    <LoadingOverlay
      isLoading={showOverlay}
      message="Daten werden gespeichert..."
    />
  )

  // Public pickup display (TV): read from across the room
  if (isScreen) {
    return (
      <>
        {overlay}
        <div className="rfp-root flex h-dvh w-full flex-col overflow-hidden">
          <PickupAmbient />
          <ScreenHeader count={count} />

          <main className="rfp-drift flex min-h-0 flex-1 flex-col gap-[1.4vw] px-[2.5vw] pb-[3vh] lg:flex-row">
            <section
              ref={cardAreaRef}
              className="min-h-0 min-w-0 flex-1 overflow-hidden"
            >
              {readyOrders && readyOrders.length === 0 && <PickupEmptyState />}
              {readyOrders && readyOrders.length > 0 && (
                // Equal fixed-size cards, newest first (query order: created_at desc),
                // flowing from the top left to the right, then wrapping.
                // They only shrink (fitCards) once they no longer fit.
                <div
                  className="flex flex-row flex-wrap content-start"
                  style={{ gap: fit.gap }}
                >
                  {readyOrders.map((order) => (
                    <Popover key={order.id}>
                      <PopoverTrigger asChild>
                        <PickupOrderCard
                          ref={registerCard(order.id)}
                          order={order}
                          variant="screen"
                          fresh={freshIds.has(order.id)}
                          showTable={!hideTableNumber && tableNumberVisible}
                          cardWidth={fit.cardWidth}
                          showItems={fit.cardWidth >= MIN_ITEMS_CARD_WIDTH}
                        />
                      </PopoverTrigger>
                      <PopoverContent className="rfp-root flex w-72 flex-col gap-2 rounded-2xl border-[var(--rfp-line)] bg-[#1c1714] p-3 text-[var(--rfp-cream)]">
                        <p className="px-1 pb-1 text-sm text-[var(--rfp-cream-dim)]">
                          Bestellung{' '}
                          <span className="rfp-num text-[var(--rfp-amber)]">
                            #{order.order_number}
                          </span>
                        </p>
                        <PopoverClose asChild>
                          <button
                            type="button"
                            className="rfp-btn rfp-btn-primary h-12 text-base"
                            onClick={() => finishOrder(order)}
                          >
                            {finishLabel(order)}
                          </button>
                        </PopoverClose>
                        <PopoverClose asChild>
                          <button
                            type="button"
                            className="rfp-btn rfp-btn-ghost h-11 text-sm"
                            onClick={() => backToProcessing(order)}
                          >
                            {processingLabel(order)}
                          </button>
                        </PopoverClose>
                        <button
                          type="button"
                          className="rfp-btn rfp-btn-ghost h-11 text-sm"
                          tabIndex={-1}
                          onClick={() => announceOrder(order)}
                        >
                          {announceLabel(order)}
                        </button>
                      </PopoverContent>
                    </Popover>
                  ))}
                </div>
              )}
            </section>

            <InProcessPage
              chipRects={chipRects}
              className="max-h-[24vh] w-full shrink-0 lg:max-h-none lg:w-[19vw] lg:min-w-[240px]"
            />
          </main>

          {call && (
            <PickupCallOverlay
              key={call.id}
              orderNumber={call.orderNumber}
              customerName={
                readyOrders?.find(
                  (order) => order.order_number === call.orderNumber,
                )?.customer_name
              }
            />
          )}
        </div>
      </>
    )
  }

  // Staff view inside the admin layout: follows the app theme, big touch buttons
  return (
    <>
      {overlay}
      <div className="-mx-4 space-y-4 py-3 md:mx-0 lg:py-4">
        <StaffHeader count={staffOrders?.length} />

        {staffOrders && staffOrders.length === 0 && <StaffEmptyState />}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3 2xl:grid-cols-4">
          {staffOrders?.map((order) => (
            <PickupOrderCard
              key={order.id}
              order={order}
              variant="staff"
              fresh={freshIds.has(order.id)}
              showTable={!hideTableNumber && tableNumberVisible}
              actions={
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    className="col-span-2 h-14 gap-2 bg-emerald-700 text-lg text-white hover:bg-emerald-800"
                    onClick={() => schedulePickup(order)}
                  >
                    {finishLabel(order)}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-12 gap-2 text-[15px]"
                    onClick={() => backToProcessing(order)}
                  >
                    {processingLabel(order)}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-12 gap-2 text-[15px]"
                    tabIndex={-1}
                    onClick={() => announceOrder(order)}
                  >
                    {announceLabel(order)}
                  </Button>
                </div>
              }
            />
          ))}
        </div>
      </div>
    </>
  )
}

export default ReadyForPickup
