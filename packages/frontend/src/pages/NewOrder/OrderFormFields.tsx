import { PAYMENT_METHODS } from '@/data/data'
import { type RevenueStream } from '@/data/useRevenueStreams.tsx'
import { Label } from '@radix-ui/react-label'

import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

type OrderFormFieldsProps = {
  orderComment: string
  onOrderCommentChange: (value: string) => void
  orderName: string
  onOrderNameChange: (value: string) => void
  tableNumber: string
  tableNumbers: string[]
  /** 'none' => no table */
  onTableNumberChange: (value: string) => void
  paymentMethod: string
  onPaymentMethodChange: (method: string) => void
  /** Disables "Café Karte" as payment method */
  cartHasCafeCard: boolean
  revenueStreams: RevenueStream[] | undefined
  selectedRevenueStream: number | null
  onRevenueStreamChange: (value: string) => void
}

/** Comment, customer name, table, payment method and revenue stream */
const OrderFormFields = ({
  orderComment,
  onOrderCommentChange,
  orderName,
  onOrderNameChange,
  tableNumber,
  tableNumbers,
  onTableNumberChange,
  paymentMethod,
  onPaymentMethodChange,
  cartHasCafeCard,
  revenueStreams,
  selectedRevenueStream,
  onRevenueStreamChange,
}: OrderFormFieldsProps) => (
  <>
    {/* Comment Field */}
    <Textarea
      className="mt-2"
      placeholder="Kommentar (optional)"
      value={orderComment}
      onChange={(e) => onOrderCommentChange(e.target.value)}
    ></Textarea>

    {/* Customer Name */}
    <Input
      className="mt-2"
      placeholder="Name (optional)"
      value={orderName}
      onChange={(e) => onOrderNameChange(e.target.value)}
    />

    {/* Table Number */}
    <Label className="mt-2 font-bold">Tischnummer</Label>
    <Select value={tableNumber || 'none'} onValueChange={onTableNumberChange}>
      <SelectTrigger className="mt-1 max-w-60">
        <SelectValue placeholder="Tisch wählen (optional)" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">Kein Tisch</SelectItem>
        {tableNumbers.map((n) => (
          <SelectItem key={n} value={n}>
            Tisch {n}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>

    {/* Payment Method */}
    <Label className="mt-2 font-bold">Bezahlung</Label>
    <RadioGroup
      value={paymentMethod}
      defaultValue={paymentMethod}
      className="mb-2 ml-1"
      onValueChange={onPaymentMethodChange}
    >
      {PAYMENT_METHODS.map((method, index) => (
        <div className="flex items-center space-x-2" key={index}>
          <RadioGroupItem
            value={method.name}
            id={`r${index + 1}`}
            disabled={method.name === 'cafe_card' && cartHasCafeCard}
          />
          <Label htmlFor={`r${index + 1}`}>{method.label}</Label>
        </div>
      ))}
    </RadioGroup>

    {/*RevenueStreams*/}
    <Label className="mt-4 font-bold">Umsatzgruppe</Label>
    <Select
      value={selectedRevenueStream?.toString() || ''}
      onValueChange={onRevenueStreamChange}
    >
      <SelectTrigger className="mt-1 max-w-60">
        <SelectValue placeholder="💰 Umsatzgruppe wählen" />
      </SelectTrigger>
      <SelectContent>
        {revenueStreams?.map((stream) => (
          <SelectItem key={stream.id} value={stream.id.toString()}>
            {stream.icon} {stream.name}
            {stream.is_default && (
              <span className="text-muted-foreground ml-2 text-xs">
                (Standard)
              </span>
            )}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </>
)

export default OrderFormFields
