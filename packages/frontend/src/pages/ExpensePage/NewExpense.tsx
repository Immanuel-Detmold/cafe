import {
  useCreateExpenseMutation,
  useExpenseQuery,
  useUpdateExpenseMutation,
} from '@/data/useExpense'
import { RevenueStreamSelection } from '@/data/useRevenueStreams.tsx'
import {
  EuroToCents,
  centsToEuro,
} from '@/generalHelperFunctions/currencyHelperFunction'
import { formatDateToISO } from '@/generalHelperFunctions/dateHelperFunctions'
import { onPriceChange } from '@/generalHelperFunctions/inputHelper'
import { Label } from '@radix-ui/react-label'
import { ChevronLeftIcon, SaveIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { RevenueStreamSelect } from '@/components/RevenueStreamSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/use-toast'

import { DatePickerWithPresets } from './DatePickerWithPresets'
import DeleteExpense from './DeleteExpense'

const NewExpense = () => {
  const [price, setPrice] = useState<string>('')
  const [comment, setComment] = useState('')
  const [purchaseDate, setPurchaseDate] = useState<Date>()
  // 'all' = "Alle Gruppen" (revenue_stream_id NULL)
  const [revenueStream, setRevenueStream] =
    useState<RevenueStreamSelection>('all')

  // Hooks
  const navigate = useNavigate()
  const { toast } = useToast()
  const { expenseId } = useParams()

  // Data & Mutation
  const saveExpenseMutation = useCreateExpenseMutation()
  const { mutate: editExpense } = useUpdateExpenseMutation(
    expenseId ? parseInt(expenseId) : 0,
  )
  const expenseData = useExpenseQuery({
    id: expenseId ? Number(expenseId) : undefined,
  })

  // Functions
  const handleSaveExpense = () => {
    if (!price || !purchaseDate) {
      toast({
        title: 'Bitte alle Felder ausfüllen.',
      })
      return
    }
    const expense = {
      price: EuroToCents(price),
      comment,
      purchase_date: formatDateToISO(purchaseDate),
      revenue_stream_id: revenueStream === 'all' ? null : revenueStream,
    }

    // Edit Expense
    if (expenseId) {
      editExpense(expense, {
        onSuccess: () => {
          toast({
            title: 'Ausgabe erfolgreich aktualisiert ✔',
            duration: 2000,
          })
          navigate('/admin/expense')
        },
        onError: () => {
          toast({
            title: `Fehler beim Aktualisieren der Ausgabe ❌`,
            duration: 2000,
          })
        },
      })
    } else {
      // Create New Expense
      saveExpenseMutation.mutate(expense, {
        onSuccess: () => {
          toast({ title: 'Ausgabe erfolgreich hinzugefügt ✔' })
          navigate('/admin/expense')
        },
        onError: (error) => {
          console.log(error)
          toast({ title: `Fehler beim Speichern der Ausgabe ❌` })
        },
      })
    }
  }

  // Use Effect, if edit mode, Load expense data
  useEffect(() => {
    if (expenseId !== undefined && expenseData.data !== undefined) {
      const data = expenseData.data
      if (data) {
        setPrice(centsToEuro(data.price))
        setComment(data.comment?.toString() || '')
        setPurchaseDate(new Date(data.purchase_date))
        setRevenueStream(data.revenue_stream_id ?? 'all')
      }
    }
  }, [expenseId, expenseData.data])

  return (
    <div className="mt-2 flex flex-col items-center">
      <div className="w-full max-w-xl">
        <div className="mt-2 flex flex-col">
          {/* Purchase price */}
          <Label htmlFor="price" className="font-bold">
            Preis
          </Label>
          <Input
            id="price"
            value={price}
            type="text"
            onChange={(e) => setPrice(onPriceChange(e.target.value))}
            className="mt-1"
            placeholder="Preis der Ausgabe"
          />

          {/* Comment */}
          <Label htmlFor="comment" className="mt-4 font-bold">
            Kommentar
          </Label>
          <Input
            id="comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="mt-1"
            placeholder="Kommentar"
          />

          {/* Purchase Date */}
          <Label htmlFor="purchase_date" className="mt-4 font-bold">
            Kaufdatum
          </Label>
          <DatePickerWithPresets
            purchaseDate={purchaseDate}
            setPurchaseDate={setPurchaseDate}
          />
          {/* Revenue stream (Umsatzgruppe) */}
          <div className="mt-4">
            <RevenueStreamSelect
              id="expense-revenue-stream"
              value={revenueStream}
              onChange={setRevenueStream}
            />
          </div>
          {/* <Input
            id="purchase_date"
            type="date"
            value={purchaseDate ? purchaseDate.toISOString().split('T')[0] : ''}
            onChange={(e) => setPurchaseDate(new Date(e.target.value))}
            className="mt-1"
          /> */}
        </div>

        <div className="mt-4 flex justify-between">
          <div className="flex justify-start">
            <Button
              className="mr-auto"
              onClick={() => {
                navigate('/admin/expense')
              }}
            >
              <ChevronLeftIcon className="cursor-pointer" />
            </Button>
          </div>

          <div className="flex justify-end">
            {expenseId && <DeleteExpense expenseId={Number(expenseId)} />}
            <Button onClick={handleSaveExpense} className="ml-2">
              <SaveIcon className="mr-1 cursor-pointer" />
              Speichern
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NewExpense
