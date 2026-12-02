import { centsToEuro } from '@/generalHelperFunctions/currencyHelperFunction'
import { Label } from '@radix-ui/react-label'
import { AlertTriangle, Loader2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

import {
  type StockWarning,
  formatCashChange,
  shouldShowCashChange,
} from './orderCartLogic'

type StockWarningDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  stockWarnings: StockWarning[]
  onConfirm: () => void
}

export const StockWarningDialog = ({
  open,
  onOpenChange,
  stockWarnings,
  onConfirm,
}: StockWarningDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-sm">
      <DialogHeader>
        <DialogTitle>
          <AlertTriangle className="inline h-5 w-5 text-amber-500" />{' '}
          Verfügbarkeit
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-2 py-2">
        <p className="text-sm">
          Folgende Produkte sind nicht in ausreichender Menge verfügbar:
        </p>
        <ul className="space-y-1">
          {stockWarnings.map((w) => (
            <li
              key={w.name}
              className="flex justify-between rounded border px-3 py-2 text-sm"
            >
              <span className="font-medium">{w.name}</span>
              <span className="text-muted-foreground">
                {w.available === 0
                  ? 'Ausverkauft'
                  : `${w.available} verfügbar, ${w.requested} bestellt`}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-muted-foreground text-sm">
          Möchtest du trotzdem fortfahren?
        </p>
      </div>
      <DialogFooter className="gap-2 sm:gap-0">
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Abbrechen
        </Button>
        <Button onClick={onConfirm}>Trotzdem bestellen</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
)

type CashPaymentDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Cents */
  orderPrice: number
  cashGiven: string
  setCashGiven: (value: string) => void
  onConfirm: () => void
}

export const CashPaymentDialog = ({
  open,
  onOpenChange,
  orderPrice,
  cashGiven,
  setCashGiven,
  onConfirm,
}: CashPaymentDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-xs">
      <DialogHeader>
        <DialogTitle>Barzahlung</DialogTitle>
      </DialogHeader>
      <div className="space-y-3 py-2">
        <div>
          <Label className="text-muted-foreground text-sm">Zu zahlen</Label>
          <p className="text-2xl font-bold">{centsToEuro(orderPrice)} €</p>
        </div>
        <div>
          <Label htmlFor="cash-given" className="text-sm">
            Gegeben
          </Label>
          <Input
            id="cash-given"
            type="number"
            step="0.01"
            min="0"
            autoFocus
            placeholder="0,00"
            value={cashGiven}
            onChange={(e) => setCashGiven(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onConfirm()}
            className="mt-1"
          />
        </div>
        {shouldShowCashChange(cashGiven, orderPrice) && (
          <div>
            <Label className="text-muted-foreground text-sm">Rückgeld</Label>
            <p className="text-xl font-semibold text-green-600">
              {formatCashChange(cashGiven, orderPrice)} €
            </p>
          </div>
        )}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Abbrechen
        </Button>
        <Button onClick={onConfirm}>Bestätigen</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
)

type TerminalPaymentDialogProps = {
  open: boolean
  /** Cents */
  orderPrice: number
  terminalLoading: boolean
  onCancel: () => void
  onConfirm: () => void
}

/** Can't be dismissed by clicking outside — only via its buttons */
export const TerminalPaymentDialog = ({
  open,
  orderPrice,
  terminalLoading,
  onCancel,
  onConfirm,
}: TerminalPaymentDialogProps) => (
  <Dialog open={open} onOpenChange={() => {}}>
    <DialogContent
      className="max-w-xs"
      onInteractOutside={(e) => e.preventDefault()}
    >
      <DialogHeader>
        <DialogTitle>Terminal-Zahlung</DialogTitle>
      </DialogHeader>
      <div className="space-y-3 py-2">
        <p className="text-2xl font-bold">{centsToEuro(orderPrice)} €</p>
        {terminalLoading ? (
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Loader2Icon className="h-4 w-4 animate-spin" />
            Wird ans Terminal gesendet...
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            Bitte auf Zahlung des Kunden am Terminal warten.
          </p>
        )}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button disabled={terminalLoading} onClick={onConfirm}>
          Zahlung bestätigt
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
)
