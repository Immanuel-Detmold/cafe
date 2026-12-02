import { useOrdersAndItemsQueryV2 } from '@/data/useOrders'
import {
  getEndOfDayToday,
  getStartOfDayToday,
} from '@/generalHelperFunctions/dateHelperFunctions'
import { ChefHatIcon } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'

import type { ChipRects } from './useFlyIn'

/**
 * "In Zubereitung" (waiting + processing orders).
 * /screen only. Always rendered (quiet empty state) so the layout doesn't
 * jump: side column from lg (1024px), a row under the grid below that.
 */
const InProcessPage = ({
  className = '',
  chipRects,
}: {
  className?: string
  /** screen: filled with each chip's rect after every render (fly-in source) */
  chipRects?: ChipRects
}) => {
  const startDate = getStartOfDayToday().finalDateString
  const endDate = getEndOfDayToday().endOfDayString

  const { data: openOrders } = useOrdersAndItemsQueryV2({
    statusList: ['processing', 'waiting'],
    startDate: startDate,
    endDate: endDate,
  })

  const listRef = useRef<HTMLUListElement>(null)
  useLayoutEffect(() => {
    if (!chipRects || !listRef.current) return
    listRef.current
      .querySelectorAll<HTMLElement>('[data-order-id]')
      .forEach((el) => {
        chipRects.current.set(
          Number(el.dataset.orderId),
          el.getBoundingClientRect(),
        )
      })
  })

  const empty = !openOrders || openOrders.length === 0

  return (
    <aside
      className={`flex min-h-0 flex-col overflow-hidden p-[clamp(14px,1.3vw,28px)] ${className}`}
    >
      <div className="flex items-center gap-3">
        <ChefHatIcon
          className="h-[2.6vh] w-[2.6vh] text-[#a98a56]"
          strokeWidth={1.5}
        />
        <h2 className="text-[2vh] font-medium uppercase leading-none tracking-[0.24em] text-[var(--rfp-cream-dim)]">
          In Zubereitung
        </h2>
      </div>
      <div className="rfp-divider my-[1.6vh]" />

      {empty ? (
        <p className="py-[1vh] text-[2.2vh] text-[var(--rfp-cream-faint)]">
          Gerade nichts in Zubereitung
        </p>
      ) : (
        <ul
          ref={listRef}
          className="flex min-h-0 flex-wrap content-start gap-[1.1vh] overflow-hidden lg:grid lg:grid-cols-2"
        >
          {openOrders.map((order) => {
            const processing = order.status === 'processing'
            return (
              <li
                key={order.id}
                data-order-id={order.id}
                className={`flex items-center justify-between gap-[0.8vw] rounded-lg px-[1vw] py-[0.9vh] ${processing ? '' : ''}`}
              >
                <span
                  className={`rfp-num text-[4.2vh] ${processing ? 'text-[var(--rfp-cream)]' : 'text-[var(--rfp-cream-faint)]'}`}
                >
                  {order.order_number}
                </span>
                <span
                  className={processing ? 'rfp-dot' : 'rfp-dot-idle'}
                  title={processing ? 'Wird zubereitet' : 'Wartet'}
                />
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-auto flex flex-wrap gap-x-5 gap-y-1 pt-[1.6vh] text-[1.6vh] text-[var(--rfp-cream-dim)]">
        <span className="inline-flex items-center gap-2">
          <span className="rfp-dot" /> wird zubereitet
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="rfp-dot-idle" /> wartet
        </span>
      </div>
    </aside>
  )
}

export default InProcessPage
