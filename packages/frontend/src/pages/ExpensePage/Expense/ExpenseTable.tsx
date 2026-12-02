import { useExpensesQuery } from '@/data/useExpense'
import { useSelectedRevenueStream } from '@/data/useRevenueStreams.tsx'
import { convertToSupabaseDate } from '@/generalHelperFunctions/dateHelperFunctions'
import { filterExpensesByStream } from '@/generalHelperFunctions/expenseStreamFilter'
import { ChevronLeftIcon } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

import DateRangeFilter, {
  useStoredDateRange,
} from '@/components/DateRangeFilter'
import { RevenueStreamSelect } from '@/components/RevenueStreamSelect'
import { Button } from '@/components/ui/button'

import ExpenseStatistics from './ExpenseStatistics'
import Columns from './columns'
import { DataTable } from './data-table'

export default function ExpenseTable() {
  // Date range (own selection, persisted per device; default: current year)
  const { range, granularity, setRange } = useStoredDateRange('expense', 'year')

  // Revenue stream filter (own selection, not shared with other pages)
  const { selectedRevenueStream, setSelectedRevenueStream, revenueStreamId } =
    useSelectedRevenueStream('expense')

  // Hooks
  const navigate = useNavigate()

  // Data (same query key as in ExpenseStatistics, so it is fetched once)
  const { data: expenses } = useExpensesQuery({
    startDate: convertToSupabaseDate(range.from),
    endDate: convertToSupabaseDate(range.to),
  })
  // Table shows the expenses that count for the selected group
  const tableExpenses = useMemo(
    () => filterExpensesByStream(expenses ?? [], revenueStreamId),
    [expenses, revenueStreamId],
  )
  const columns = Columns()

  return (
    <div className="container mx-auto py-10">
      {/* Revenue stream + time range */}
      <div className="flex flex-col gap-4">
        <RevenueStreamSelect
          value={selectedRevenueStream}
          onChange={setSelectedRevenueStream}
        />
        <DateRangeFilter
          granularity={granularity}
          range={range}
          onChange={setRange}
        />
      </div>

      {/* Statistics */}
      <ExpenseStatistics
        range={range}
        granularity={granularity}
        revenueStreamId={revenueStreamId}
      />

      {/* Table */}
      <DataTable
        columns={columns}
        data={tableExpenses}
        title="Ausgaben im Zeitraum"
      />

      <div className="flex justify-between">
        <Button
          className="mr-auto"
          onClick={() => {
            navigate('/admin/new-order')
          }}
        >
          <ChevronLeftIcon className="cursor-pointer" />
        </Button>
      </div>
    </div>
  )
}
