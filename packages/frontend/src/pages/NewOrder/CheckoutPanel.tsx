import { centsToEuro } from '@/generalHelperFunctions/currencyHelperFunction'
import { Loader2Icon, RotateCcw, ShoppingCart } from 'lucide-react'
import { type ReactNode } from 'react'

import { Button } from '@/components/ui/button'

type CheckoutPanelProps = {
  /** Number of articles (sum of quantities) */
  itemCount: number
  /** Cents */
  sumOrderPrice: number
  /** Cart lines */
  cart: ReactNode
  /** Order form fields, receipt and custom-price switches */
  details: ReactNode
  isEditMode: boolean
  isSaving: boolean
  payDisabled: boolean
  onPay: () => void
  onReset: () => void
}

/**
 * Cart + checkout as one panel: header, scrolling body (cart lines, order
 * fields) and a fixed footer with the total and Bezahlen/Reset. Rendered once:
 * as the right column on lg+, in the bottom sheet below lg.
 */
const CheckoutPanel = ({
  itemCount,
  sumOrderPrice,
  cart,
  details,
  isEditMode,
  isSaving,
  payDisabled,
  onPay,
  onReset,
}: CheckoutPanelProps) => (
  <div className="flex h-full min-h-0 flex-col">
    <div className="flex items-center gap-2 border-b px-4 py-3 pr-12 lg:pr-4">
      <h2 className="text-base font-semibold tracking-tight">
        {isEditMode ? 'Bestellung bearbeiten' : 'Warenkorb'}
      </h2>
      {itemCount > 0 && (
        <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-medium tabular-nums">
          {itemCount} Artikel
        </span>
      )}
    </div>

    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
      {cart}
      <div className="mt-4 flex flex-col border-t pb-2 pt-3">{details}</div>
    </div>

    <div className="bg-card space-y-3 border-t px-4 pb-4 pt-3">
      <div className="flex items-baseline justify-between">
        <span className="text-muted-foreground text-sm">Summe</span>
        <span className="text-2xl font-bold tabular-nums tracking-tight">
          {centsToEuro(sumOrderPrice)} €
        </span>
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          className="h-12 shrink-0 rounded-xl px-4"
          onClick={onReset}
        >
          <RotateCcw className="mr-1.5 h-4 w-4" />
          Reset
        </Button>
        <Button
          className="h-12 flex-1 rounded-xl bg-amber-600 text-base font-semibold text-white shadow-sm hover:bg-amber-700"
          disabled={payDisabled}
          onClick={onPay}
        >
          {isSaving ? (
            <Loader2Icon className="h-6 w-6 animate-spin" />
          ) : (
            'Bezahlen'
          )}
          <ShoppingCart className="ml-2 h-5 w-5" />
        </Button>
      </div>
    </div>
  </div>
)

export default CheckoutPanel
