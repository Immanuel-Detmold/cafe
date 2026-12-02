import { Label } from '@radix-ui/react-label'

import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

type OrderPriceSectionProps = {
  printReceipt: boolean
  onTogglePrintReceipt: () => void
  customPrice: boolean
  onToggleCustomPrice: () => void
  customPriceValue: string
  onCustomPriceInput: (value: string) => void
}

/** "Kassenbon drucken" and "abweichender Preis" (sum + cart: CheckoutPanel) */
const OrderPriceSection = ({
  printReceipt,
  onTogglePrintReceipt,
  customPrice,
  onToggleCustomPrice,
  customPriceValue,
  onCustomPriceInput,
}: OrderPriceSectionProps) => (
  <div className="mt-4 space-y-3">
    {/* Printing Receipt */}
    <div className="flex min-h-11 items-center gap-3">
      <Switch
        id="print-receipt"
        checked={printReceipt}
        onCheckedChange={onTogglePrintReceipt}
      />
      <Label htmlFor="print-receipt" className="text-sm font-semibold">
        Kassenbon drucken
      </Label>
    </div>

    {/* Custom Price */}
    <div>
      <div className="flex min-h-11 items-center gap-3">
        <Switch
          id="custom-price-switch"
          checked={customPrice}
          onCheckedChange={onToggleCustomPrice}
        />
        <Label htmlFor="custom-price-switch" className="text-sm font-semibold">
          Kunde bezahlt abweichenden Preis
        </Label>
      </div>
      <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
        Da die Bezahlung auf Spendenbasis beruht, hat der Kunde das Recht, einen
        selbst bestimmten Betrag zu bezahlen. Ist das der Fall, aktiviere diese
        Checkbox.
      </p>
    </div>

    {/* Make Input field for custom number, if customer wants to pay custom price */}
    {customPrice && (
      <div>
        <Label htmlFor="custom-price" className="text-sm font-semibold">
          Bezahlter Preis
        </Label>
        <Input
          className="mt-1"
          id="custom-price"
          type="string"
          value={customPriceValue}
          onChange={(e) => onCustomPriceInput(e.target.value)}
        />
      </div>
    )}
  </div>
)

export default OrderPriceSection
