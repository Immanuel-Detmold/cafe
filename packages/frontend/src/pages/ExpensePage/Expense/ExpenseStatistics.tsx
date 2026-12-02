import { useExpensesQuery } from '@/data/useExpense'
import { useOrdersAndItemsQueryV2 } from '@/data/useOrders'
import { centsToEuro } from '@/generalHelperFunctions/currencyHelperFunction'
import { convertToSupabaseDate } from '@/generalHelperFunctions/dateHelperFunctions'
import { getSumPriceCents } from '@/pages/Statistic/helperFunctions'
import { ChevronsUpDown, Loader2Icon } from 'lucide-react'

import { DateRange, Granularity } from '@/components/DateRangeFilter'
import RevenueExpenseChart from '@/components/RevenueExpenseChart'
import { RevenueStreamIcon } from '@/components/RevenueStreamSelect'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { Label } from '@/components/ui/label'

type expenseProps = {
  range: DateRange
  granularity: Granularity
  // undefined = all revenue streams
  revenueStreamId?: number
}

// Short heading for the KPI cards, e.g. "Jahr 2026", "Dezember 2026"
const formatRangeLabel = (range: DateRange, granularity: Granularity) => {
  const from = range.from.toLocaleDateString('de-DE')
  const to = range.to.toLocaleDateString('de-DE')
  switch (granularity) {
    case 'year':
      return `Jahr ${range.from.getFullYear()}`
    case 'month':
      return range.from.toLocaleDateString('de-DE', {
        month: 'long',
        year: 'numeric',
      })
    case 'day':
      return from
    default:
      return from === to ? from : `${from} – ${to}`
  }
}

const ExpenseStatistics = ({
  range,
  granularity,
  revenueStreamId,
}: expenseProps) => {
  const startDate = convertToSupabaseDate(range.from)
  const endDate = convertToSupabaseDate(range.to)

  // Request data
  const { data: orders, isLoading: l2 } = useOrdersAndItemsQueryV2({
    statusList: ['finished'],
    startDate,
    endDate,
    revenue_stream_id: revenueStreamId,
  })

  const { data: expenses, isLoading: l1 } = useExpensesQuery({
    startDate,
    endDate,
  })

  // Turnover: same revenue definition as the Statistik page (excludes
  // free_drink/youth/cafe_card payments, see getSumPriceCents)
  const turnover = orders ? getSumPriceCents(orders) : undefined

  // Sum expenses (not linked to revenue streams, always all expenses)
  const sumExpenses = expenses ? getSumPriceCents(expenses) : undefined

  // Profit
  const profit =
    turnover !== undefined && sumExpenses !== undefined
      ? turnover - sumExpenses
      : undefined

  const rangeLabel = formatRangeLabel(range, granularity)

  return (
    <>
      {/* Statistic */}
      {(l2 || l1) && (
        <Label className="mt-4 flex items-center font-bold">
          <Loader2Icon className="animate-spin" />{' '}
          <span className="ml-1">Daten werden geladen...</span>
        </Label>
      )}

      <div className="mt-4 grid w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {/* Turnover */}
        <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
          <Label className="text-base">{rangeLabel}</Label>
          <Label className="text-2xl font-bold">
            {turnover !== undefined ? centsToEuro(turnover) + '€' : '...'}
          </Label>
          <div className="flex items-center gap-2">
            <RevenueStreamIcon
              value={revenueStreamId === undefined ? 'all' : revenueStreamId}
            />
            <Label className="text-muted-foreground">Umsatz</Label>
          </div>
        </div>

        {/* Expenses */}
        <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
          <Label className="text-base">{rangeLabel}</Label>
          <Label className="text-2xl font-bold">
            {sumExpenses !== undefined ? centsToEuro(sumExpenses) + '€' : '...'}
          </Label>
          <Label className="text-muted-foreground">
            Ausgaben{revenueStreamId !== undefined && ' (alle Gruppen)'}
          </Label>
        </div>

        {/* Profit */}
        <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
          <Label className="text-base">{rangeLabel}</Label>
          <Label className="text-2xl font-bold">
            {profit !== undefined ? centsToEuro(profit) + '€' : '...'}
          </Label>
          <Label className="text-muted-foreground">Gewinn</Label>
        </div>
      </div>
      <Collapsible className="p-2">
        <CollapsibleTrigger>
          <div className="flex items-center">
            <p>Liniendiagramm anzeigen</p>
            <Button variant="ghost" size="sm" className="w-9 p-0">
              <ChevronsUpDown className="h-4 w-4" />
            </Button>
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent>
          {expenses && orders && (
            <div className="mb-2 mt-2">
              <RevenueExpenseChart
                orders={orders}
                expenses={expenses}
                range={range}
              />
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </>
  )
}

export default ExpenseStatistics
