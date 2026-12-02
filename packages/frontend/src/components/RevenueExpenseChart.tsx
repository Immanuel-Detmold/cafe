import { Expense } from '@/data/useExpense'
import { groupRevenueExpenseByBucket } from '@/generalHelperFunctions/statisticHelper'
import { useMemo } from 'react'
import { CartesianGrid, Line, LineChart, XAxis } from 'recharts'

import { DateRange } from '@/components/DateRangeFilter'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'

const revenueExpenseConfig: ChartConfig = {
  revenue: {
    label: 'Umsatz',
    color: 'hsl(var(--chart-2))',
  },
  expenses: {
    label: 'Ausgaben',
    color: 'hsl(var(--chart-1))',
  },
}

// "Umsatz & Ausgaben" line chart for the Statistik and Ausgaben pages.
// Buckets by day for ranges up to 62 days, by month for longer ones, and
// counts only revenue orders (see groupRevenueExpenseByBucket).
const RevenueExpenseChart = ({
  orders,
  expenses,
  range,
}: {
  orders: { price: number; payment_method?: string; created_at: string }[]
  expenses: Expense[]
  range: DateRange
}) => {
  const bucketData = useMemo(
    () => groupRevenueExpenseByBucket(orders, expenses, range),
    [orders, expenses, range],
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Umsatz & Ausgaben</CardTitle>
        <CardDescription>
          {range.from.toLocaleDateString('de-DE')} –{' '}
          {range.to.toLocaleDateString('de-DE')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={revenueExpenseConfig}>
          <LineChart
            accessibilityLayer
            data={bucketData}
            margin={{ left: 12, right: 12 }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="bucket"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Line
              dataKey="revenue"
              type="monotone"
              stroke="var(--color-revenue)"
              strokeWidth={2}
              dot={true}
            />
            <Line
              dataKey="expenses"
              type="monotone"
              stroke="var(--color-expenses)"
              strokeWidth={2}
              dot={true}
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

export default RevenueExpenseChart
