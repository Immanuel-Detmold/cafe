import { imgPlaceHolder } from '@/data/data'
import { OrdersAndItems } from '@/data/useOrders'
import { UserRoundIcon, UtensilsCrossed } from 'lucide-react'
import { CSSProperties, HTMLAttributes, ReactNode, forwardRef } from 'react'

import { CARD_RATIO, getOptionName } from './pickupLayout'

export type PickupOrder = OrdersAndItems[number]

type Props = HTMLAttributes<HTMLDivElement> & {
  order: PickupOrder
  variant: 'screen' | 'staff'
  fresh: boolean
  showTable: boolean
  /** screen only: shared card width in px (from fitCards) */
  cardWidth?: number
  /** screen only: list items (hidden when cards get too small to read) */
  showItems?: boolean
  /** staff only: action buttons */
  actions?: ReactNode
}

const itemName = (item: PickupOrder['OrderItems'][number]) =>
  item.Products?.name ?? item.product_name

export const PickupOrderCard = forwardRef<HTMLDivElement, Props>(
  (
    {
      order,
      variant,
      fresh,
      showTable,
      cardWidth = 400,
      showItems = true,
      actions,
      className = '',
      style,
      ...rest
    },
    ref,
  ) => {
    const items = order.OrderItems ?? []
    const table = showTable && order.table_number ? order.table_number : null

    if (variant === 'screen') {
      // Fixed width (all equal, see fitCards); every size derives from --cw.
      // Height follows the content, capped at the fitCards height so the grid still fits.
      // Solid espresso signage card with a 1px brass hairline (see pickup.css).
      const shown = items.length > 3 ? items.slice(0, 2) : items
      const hidden = items.length - shown.length
      return (
        <div
          ref={ref}
          {...rest}
          className={`rfp-card flex flex-none cursor-pointer select-none flex-col items-center overflow-hidden text-center ${fresh ? 'rfp-fresh' : ''} ${className}`}
          style={
            {
              ...style,
              '--cw': `${cardWidth}px`,
              width: 'var(--cw)',
              maxHeight: `calc(var(--cw) * ${CARD_RATIO})`,
              padding: 'calc(var(--cw) * 0.045) calc(var(--cw) * 0.065)',
              borderRadius: 'calc(var(--cw) * 0.03)',
            } as CSSProperties
          }
        >
          {fresh && (
            <span
              className="absolute font-semibold uppercase tracking-[0.2em] text-[#c9a25e]"
              style={{
                fontSize: 'calc(var(--cw) * 0.036)',
                top: 'calc(var(--cw) * 0.045)',
                right: 'calc(var(--cw) * 0.065)',
              }}
            >
              Neu
            </span>
          )}

          <p
            className="rfp-num rfp-chalk-num"
            style={{
              fontSize: 'calc(var(--cw) * 0.32)',
              marginTop: 'calc(var(--cw) * 0.02)',
            }}
          >
            <span className="rfp-hash">#</span>
            {order.order_number}
          </p>

          {order.customer_name && (
            <p
              className="w-full truncate font-normal leading-tight tracking-[0.04em] text-[var(--rfp-cream-dim)]"
              style={{
                fontSize: 'calc(var(--cw) * 0.072)',
                marginTop: 'calc(var(--cw) * 0.02)',
              }}
            >
              {order.customer_name}
            </p>
          )}

          <div
            className="rfp-divider w-full"
            style={{ marginTop: 'calc(var(--cw) * 0.035)' }}
          />

          {showItems && shown.length > 0 && (
            <div
              className="w-full text-left"
              style={{
                fontSize: 'calc(var(--cw) * 0.047)',
                marginTop: 'calc(var(--cw) * 0.035)',
              }}
            >
              <ul className="space-y-[0.35em]">
                {shown.map((item) => (
                  <li
                    key={item.id}
                    className="flex min-w-0 items-start gap-[0.5em]"
                  >
                    <span className="rfp-qty">{item.quantity}×</span>
                    <span className="line-clamp-2 leading-[1.2] text-[rgba(241,231,208,0.8)]">
                      {itemName(item)}
                    </span>
                  </li>
                ))}
                {hidden > 0 && (
                  <li className="pl-[2.4em] text-[var(--rfp-cream-dim)]">
                    + {hidden} weitere
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>
      )
    }

    // Staff: plain app card (follows light/dark theme), everything needed to hand over
    return (
      <div
        ref={ref}
        {...rest}
        style={style}
        className={`bg-card text-card-foreground flex flex-col rounded-2xl border p-4 shadow-sm transition-shadow sm:p-5 ${fresh ? 'shadow-amber-500/20 ring-2 ring-amber-500/70' : ''} ${className}`}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="flex items-start text-5xl">
            <span className="rfp-num text-muted-foreground mr-0.5 mt-1 text-[0.45em] font-medium">
              #
            </span>
            <span className="rfp-num">{order.order_number}</span>
          </p>
          <div className="flex flex-col items-end gap-1.5">
            {fresh && (
              <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-white">
                Neu
              </span>
            )}
            {table && (
              <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-medium">
                <UtensilsCrossed className="text-muted-foreground h-3.5 w-3.5" />
                Tisch {table}
              </span>
            )}
          </div>
        </div>

        {order.customer_name && (
          <p
            className="mt-2 flex min-w-0 items-center gap-2 text-lg font-semibold"
            title={order.customer_name}
          >
            <UserRoundIcon className="text-muted-foreground h-5 w-5 shrink-0" />
            <span className="truncate">{order.customer_name}</span>
          </p>
        )}

        {items.length > 0 && (
          <ul className="mt-3 space-y-2.5 border-t pt-3">
            {items.map((item) => {
              const option = getOptionName(item.option)
              const image = item.Products?.images?.[0] || imgPlaceHolder
              return (
                <li key={item.id} className="flex items-center gap-3">
                  <img
                    src={image}
                    alt=""
                    loading="lazy"
                    className="bg-muted h-11 w-11 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[15px] font-medium leading-snug">
                      {itemName(item)}
                    </p>
                    {option && (
                      <p className="text-muted-foreground truncate text-xs">
                        {option}
                      </p>
                    )}
                  </div>
                  <span className="bg-secondary text-secondary-foreground shrink-0 rounded-full px-2.5 py-0.5 text-sm font-semibold tabular-nums">
                    {item.quantity}×
                  </span>
                </li>
              )
            })}
          </ul>
        )}

        {actions && <div className="mt-auto pt-4">{actions}</div>}
      </div>
    )
  },
)

PickupOrderCard.displayName = 'PickupOrderCard'
