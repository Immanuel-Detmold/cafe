import { type Product } from '@/data/useProducts'
import { centsToEuro } from '@/generalHelperFunctions/currencyHelperFunction'
import { Label } from '@radix-ui/react-label'

import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

import OrderDetailsPage from './OrderDetailsPage'
import { type ProductOrder } from './orderCartLogic'

type OrderPriceSectionProps = {
  dataOrderItems: ProductOrder[]
  handleDeleteOrderItem: (id: string) => void
  products: Product[]
  /** Cents */
  sumOrderPrice: number
  printReceipt: boolean
  onTogglePrintReceipt: () => void
  customPrice: boolean
  onToggleCustomPrice: () => void
  customPriceValue: string
  onCustomPriceInput: (value: string) => void
}

/** Sum + cart details, "Kassenbon drucken" and "abweichender Preis" */
const OrderPriceSection = ({
  dataOrderItems,
  handleDeleteOrderItem,
  products,
  sumOrderPrice,
  printReceipt,
  onTogglePrintReceipt,
  customPrice,
  onToggleCustomPrice,
  customPriceValue,
  onCustomPriceInput,
}: OrderPriceSectionProps) => (
  <>
    {/* Costs */}
    <div className="mt-4 flex items-center">
      <Label className="w-min whitespace-nowrap rounded-lg border p-2 font-bold text-orange-600">
        Summe: {centsToEuro(sumOrderPrice)}€
      </Label>
      <OrderDetailsPage
        dataOrderItems={dataOrderItems}
        handleDeleteOrderItem={handleDeleteOrderItem}
        products={products}
        sumOrderPrice={sumOrderPrice}
        onlyCart={false}
      />
    </div>

    {/* Printing Receipt */}
    <div className="mt-4 flex items-center space-x-2">
      <Switch
        id="print-receipt"
        checked={printReceipt}
        onCheckedChange={onTogglePrintReceipt}
      />
      <Label htmlFor="print-receipt" className="font-bold">
        Kassenbon drucken
      </Label>
    </div>

    {/* Custom Price */}
    <div className="mt-2 flex items-center space-x-2">
      <Switch
        id="custom-price-switch"
        checked={customPrice}
        onCheckedChange={onToggleCustomPrice}
      />
      <Label htmlFor="custom-price-switch" className="font-bold">
        Kunde bezahlt abweichenden Preis
      </Label>
    </div>

    <Label className="mt-1">
      Da die Bezahlung auf Spendenbasis beruht, hat der Kunde das Recht, einen
      selbst bestimmten Betrag zu bezahlen. Ist das der Fall, aktiviere diese
      Checkbox.
    </Label>
    {/* Make Input field for custom number, if customer wants to pay custom price */}
    {customPrice && (
      <div className="mt-1">
        <Label htmlFor="custom-price" className="font-bold">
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
  </>
)

export default OrderPriceSection
