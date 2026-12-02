import { useCafeCards } from '@/data/useCafeCard'
import { useExpensesQuery } from '@/data/useExpense'
import {
  useLastOrderDateQuery,
  useOrdersAndItemsQueryV2,
} from '@/data/useOrders'
import { useSelectedRevenueStream } from '@/data/useRevenueStreams.tsx'
import { useSumUpPayoutsQuery } from '@/data/useSumUpPayouts'
import { useUser } from '@/data/useUser'
import { centsToEuro } from '@/generalHelperFunctions/currencyHelperFunction'
import {
  convertToSupabaseDate,
  getEndOfDayFromDate,
  getEndOfYear,
  getStartOfDayFromDate,
  getStartOfYear,
} from '@/generalHelperFunctions/dateHelperFunctions'
import {
  filterExpensesByStream,
  getExpenseSumsByStream,
} from '@/generalHelperFunctions/expenseStreamFilter'
import { Label } from '@radix-ui/react-label'
import { PDFDownloadLink } from '@react-pdf/renderer'
import { CreditCard, FileTextIcon, Loader2Icon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import DateRangeFilter, {
  DateRange,
  Granularity,
  buildRange,
} from '@/components/DateRangeFilter'
import {
  RevenueStreamIcon,
  RevenueStreamSelect,
} from '@/components/RevenueStreamSelect'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'

import Open from '../Open/Open'
import OrdersPDF from './GeneratePDF/OrdersPDF'
import OrderTable from './OrderTable'
import StatisticCharts from './StatisticCharts'
import {
  formatCafeCardGroups,
  getSumCafeCards,
  getSumCafeCardsGrouped,
  getSumCafeCardsOrders,
  getSumOrdersPayMethod,
  getSumPriceCents,
  getSumPriceData,
} from './helperFunctions'

const StatisticPage = () => {
  // States
  const [userRole, setUserRole] = useState('user')
  const [showAllOrders, setShowAllOrders] = useState(false)
  const [userName, setUserName] = useState('')
  const { user } = useUser()
  const isAdmin = userRole === 'admin'

  const { selectedRevenueStream, setSelectedRevenueStream, revenueStreamId } =
    useSelectedRevenueStream('statistic')

  // Time range (defaults to today, updated to last revenue day once data loads)
  const [granularity, setGranularity] = useState<Granularity>('day')
  const [range, setRange] = useState<DateRange>(() =>
    buildRange('day', new Date()),
  )
  const rangeInitialized = useRef(false)

  // Fetch most recent order date to pre-select it as the default day
  const { data: lastOrderDate } = useLastOrderDateQuery()

  // Year boundaries derived from the selected range (top KPIs follow context)
  const rangeYear = range.from.getFullYear()
  const yearStart = useMemo(
    () => convertToSupabaseDate(getStartOfYear(new Date(rangeYear, 0, 1))),
    [rangeYear],
  )
  const yearEnd = useMemo(
    () => convertToSupabaseDate(getEndOfYear(new Date(rangeYear, 0, 1))),
    [rangeYear],
  )

  // Range boundaries in Supabase format
  const rangeStart = convertToSupabaseDate(range.from)
  const rangeEnd = convertToSupabaseDate(range.to)

  // Data: selected range
  const { data: ordersRange, isLoading: lRange } = useOrdersAndItemsQueryV2({
    statusList: ['finished'],
    startDate: rangeStart,
    endDate: rangeEnd,
    revenue_stream_id: revenueStreamId,
  })

  const { data: expensesRange, isLoading: lExpRange } = useExpensesQuery({
    startDate: rangeStart,
    endDate: rangeEnd,
  })

  const { data: sumupPayouts, isLoading: lSumup } = useSumUpPayoutsQuery({
    from: range.from.toISOString(),
    to: range.to.toISOString(),
    enabled: isAdmin,
  })

  // Data: selected year (top KPIs)
  const { data: ordersYear, isLoading: lYear } = useOrdersAndItemsQueryV2({
    statusList: ['finished'],
    startDate: yearStart,
    endDate: yearEnd,
    revenue_stream_id: revenueStreamId,
  })

  const { data: expensesYear, isLoading: lExpYear } = useExpensesQuery({
    startDate: yearStart,
    endDate: yearEnd,
  })

  // Cafe cards (all time)
  const { data: cafeCardsAllTime } = useCafeCards({})
  // Cafe cards (selected year)
  const { data: cafeCardsYear } = useCafeCards({
    startDate: yearStart,
    endDate: yearEnd,
  })

  // ---- Top KPIs (year) ----
  const yearRevenueCents = useMemo(
    () => (ordersYear ? getSumPriceCents(ordersYear) : 0),
    [ordersYear],
  )
  // Expenses: with a group selected only that group's expenses count;
  // "Alle Gruppen" expenses (NULL) are shown as a hint, not subtracted.
  const yearExpenseSums = useMemo(
    () =>
      expensesYear
        ? getExpenseSumsByStream(expensesYear, revenueStreamId)
        : undefined,
    [expensesYear, revenueStreamId],
  )
  const yearExpenseCents = yearExpenseSums?.countedCents ?? 0
  const yearProfitCents = yearRevenueCents - yearExpenseCents

  // ---- Cafe cards ----
  const sumCafeCards = useMemo(
    () => (cafeCardsAllTime ? getSumCafeCards(cafeCardsAllTime) : 0),
    [cafeCardsAllTime],
  )
  const sumCafeCardsYear = useMemo(
    () => (cafeCardsYear ? getSumCafeCards(cafeCardsYear) : 0),
    [cafeCardsYear],
  )
  const cafeCardGroupsYearLabel = useMemo(() => {
    if (!cafeCardsYear) return ''
    return formatCafeCardGroups(getSumCafeCardsGrouped(cafeCardsYear))
  }, [cafeCardsYear])
  const sumYearCafeCardsPayments = useMemo(
    () => (ordersYear ? getSumCafeCardsOrders(ordersYear) : 0),
    [ordersYear],
  )

  // ---- Range KPIs ----
  const rangeRevenueCents = useMemo(
    () => (ordersRange ? getSumPriceCents(ordersRange) : 0),
    [ordersRange],
  )
  const rangeExpenseSums = useMemo(
    () =>
      expensesRange
        ? getExpenseSumsByStream(expensesRange, revenueStreamId)
        : undefined,
    [expensesRange, revenueStreamId],
  )
  const rangeExpenseCents = rangeExpenseSums?.countedCents ?? 0
  const rangeStreamExpenses = useMemo(
    () =>
      expensesRange
        ? filterExpensesByStream(expensesRange, revenueStreamId)
        : undefined,
    [expensesRange, revenueStreamId],
  )
  const rangeProfitCents = rangeRevenueCents - rangeExpenseCents

  const sumCountOrders = ordersRange ? ordersRange.length : '...'
  const sumTotalTurnover = ordersRange
    ? getSumPriceData(ordersRange) + '€'
    : '...'
  const sumTotalCash = ordersRange
    ? getSumOrdersPayMethod(ordersRange, 'cash') + '€'
    : '...'
  const sumTotalPayPal = ordersRange
    ? getSumOrdersPayMethod(ordersRange, 'paypal') + '€'
    : '...'
  const sumTotalTerminal = ordersRange
    ? getSumOrdersPayMethod(ordersRange, 'terminal') + '€'
    : '...'
  const sumTotalCafeCard = ordersRange
    ? getSumOrdersPayMethod(ordersRange, 'cafe_card') + '€'
    : '...'
  const sumTotalFreeDrinks = ordersRange
    ? getSumOrdersPayMethod(ordersRange, 'free_drink') + '€'
    : '...'
  const sumTotalOnline = ordersRange
    ? getSumOrdersPayMethod(ordersRange, 'online') + '€'
    : '...'
  const sumRangeExpenses = centsToEuro(rangeExpenseCents) + '€'
  const sumRangeProfit = centsToEuro(rangeProfitCents) + '€'

  // Label for the selected range
  const rangeLabel = useMemo(() => {
    const fromStr = range.from.toLocaleDateString('de-DE')
    const toStr = range.to.toLocaleDateString('de-DE')
    if (granularity === 'day') return `vom ${fromStr}`
    return `${fromStr} – ${toStr}`
  }, [range, granularity])

  const pdfFileName = useMemo(() => {
    const fromIso = range.from.toISOString().split('T')[0]
    const toIso = range.to.toISOString().split('T')[0]
    return `umsatz_${fromIso}_${toIso}.pdf`
  }, [range])

  const isLoading = lRange || lExpRange || lYear || lExpYear || lSumup

  // Handle range changes (ignored for non-admin users)
  const handleRangeChange = (
    newRange: DateRange,
    newGranularity: Granularity,
  ) => {
    if (!isAdmin) return
    setRange(newRange)
    setGranularity(newGranularity)
  }

  // UseEffect
  useEffect(() => {
    const role = user?.user_metadata?.role as string
    const name = user?.user_metadata?.name as string
    if (name) {
      setUserName(name)
    }
    if (role) {
      setUserRole(role)
    }
  }, [user])

  // Non-admin users are always pinned to today
  useEffect(() => {
    if (userRole !== 'admin') {
      setRange(buildRange('day', new Date()))
      setGranularity('day')
    }
  }, [userRole])

  // Once both user and last order date are known, set the initial range (once)
  useEffect(() => {
    if (rangeInitialized.current) return
    if (lastOrderDate === undefined) return // still loading
    if (!user) return // user not yet loaded
    rangeInitialized.current = true
    if (lastOrderDate) {
      setRange(buildRange('day', new Date(lastOrderDate)))
      setGranularity('day')
    }
  }, [lastOrderDate, user])

  return (
    <>
      <Label
        className="mt-2 flex h-6 items-center font-bold transition-opacity duration-200"
        style={{ opacity: isLoading ? 1 : 0, pointerEvents: 'none' }}
        aria-live="polite"
      >
        <Loader2Icon className="h-4 w-4 animate-spin" />
        <span className="ml-1">Daten werden geladen...</span>
      </Label>
      <div className="flex flex-col items-center">
        {
          <>
            {/* Revenuestream Group*/}
            <div className=" mr-auto mt-4 flex items-center space-x-4">
              <RevenueStreamSelect
                value={selectedRevenueStream}
                onChange={setSelectedRevenueStream}
              />
            </div>

            {/* Top KPIs: selected year */}
            <div className="mt-2 grid w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {/* Turnover year */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Jahr {rangeYear}</Label>
                <Label className="text-2xl font-bold">
                  {ordersYear ? centsToEuro(yearRevenueCents) + '€' : '...'}
                </Label>
                <div className="flex items-center gap-2">
                  <RevenueStreamIcon value={selectedRevenueStream} />
                  <Label className="text-muted-foreground">Umsatz</Label>
                </div>
              </div>

              {/* Expense year */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Jahr {rangeYear}</Label>
                <Label className="text-2xl font-bold">
                  {expensesYear ? centsToEuro(yearExpenseCents) + '€' : '...'}
                </Label>
                <Label className="text-muted-foreground">Ausgaben</Label>
                {yearExpenseSums && yearExpenseSums.unassignedCents > 0 && (
                  <Label className="text-muted-foreground text-xs">
                    + {centsToEuro(yearExpenseSums.unassignedCents)}€ Ausgaben
                    ohne Gruppe, nicht abgezogen
                  </Label>
                )}
              </div>

              {/* Profit year */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Jahr {rangeYear}</Label>
                <Label className="text-2xl font-bold">
                  {ordersYear && expensesYear
                    ? centsToEuro(yearProfitCents) + '€'
                    : '...'}
                </Label>
                <Label className="text-muted-foreground">Gewinn</Label>
              </div>

              {/* Money still on cards */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Übriges Guthaben auf Karten</Label>
                <Label className="text-2xl font-bold">
                  {cafeCardsAllTime
                    ? centsToEuro(
                        sumCafeCards - sumYearCafeCardsPayments,
                      ).toString() + '€'
                    : '...'}
                </Label>
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  <Label className="text-muted-foreground">Summe</Label>
                </div>
              </div>

              {/* Summe Cafe Cards */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">
                  Summe Café Karten {rangeYear}
                </Label>
                <Label className="text-2xl font-bold">
                  {cafeCardsYear
                    ? centsToEuro(sumCafeCardsYear).toString() + '€'
                    : '...'}
                </Label>
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  <Label className="text-muted-foreground">
                    {cafeCardGroupsYearLabel ? (
                      <Label className="text-muted-foreground">
                        Summe ({cafeCardGroupsYearLabel})
                      </Label>
                    ) : (
                      'Summe'
                    )}
                  </Label>
                </div>
              </div>
            </div>

            {/* Time range selection */}
            {isAdmin ? (
              <div className="mt-4 flex w-full flex-col gap-2">
                <DateRangeFilter
                  granularity={granularity}
                  range={range}
                  onChange={handleRangeChange}
                />
              </div>
            ) : (
              <div className="text-muted-foreground mt-4 text-sm">
                {range.from.toLocaleDateString('de-DE', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                })}
                {range.from.toDateString() !== range.to.toDateString() && (
                  <>
                    {' '}
                    –{' '}
                    {range.to.toLocaleDateString('de-DE', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                    })}
                  </>
                )}
              </div>
            )}
          </>
        }

        {ordersRange && (
          <div className="w-full">
            {/* Range KPIs */}
            <div className="mt-2 grid w-full grid-cols-2 gap-2 md:grid-cols-2 lg:grid-cols-4">
              {/* Count of Orders */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Bestellungen</Label>
                <Label className="text-2xl font-bold">{sumCountOrders}</Label>
                <div className="flex items-center gap-2">
                  <RevenueStreamIcon value={selectedRevenueStream} />
                  <Label className="text-muted-foreground">Anzahl</Label>
                </div>
              </div>

              {/* Sum Price */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Gesamt</Label>
                <Label className="text-2xl font-bold">{sumTotalTurnover}</Label>
                <div className="flex items-center gap-2">
                  <RevenueStreamIcon value={selectedRevenueStream} />
                  <Label className="text-muted-foreground">Umsatz</Label>
                </div>
              </div>

              {/* Sum Cash */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Bar</Label>
                <Label className="text-2xl font-bold">{sumTotalCash}</Label>
                <div className="flex items-center gap-2">
                  <RevenueStreamIcon value={selectedRevenueStream} />
                  <Label className="text-muted-foreground">Umsatz</Label>
                </div>
              </div>

              {/* Sum Cafe Card */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Café Karte</Label>
                <Label className="text-2xl font-bold">{sumTotalCafeCard}</Label>
                <div className="flex items-center gap-2">
                  <RevenueStreamIcon value={selectedRevenueStream} />
                  <Label className="text-muted-foreground">Umsatz</Label>
                </div>
              </div>

              {/* Sum Paypal */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Paypal</Label>
                <Label className="text-2xl font-bold">{sumTotalPayPal}</Label>
                <div className="flex items-center gap-2">
                  <RevenueStreamIcon value={selectedRevenueStream} />
                  <Label className="text-muted-foreground">Umsatz</Label>
                </div>
              </div>

              {/* Sum Terminal */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Terminal</Label>
                <Label className="text-2xl font-bold">{sumTotalTerminal}</Label>
                <div className="flex items-center gap-2">
                  <RevenueStreamIcon value={selectedRevenueStream} />
                  <Label className="text-muted-foreground">Umsatz</Label>
                </div>
              </div>

              {/* Sum online */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Online</Label>
                <Label className="text-2xl font-bold">{sumTotalOnline}</Label>
                <div className="flex items-center gap-2">
                  <RevenueStreamIcon value={selectedRevenueStream} />
                  <Label className="text-muted-foreground">Umsatz</Label>
                </div>
              </div>

              {/* Sum free drinks */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Freigetränke</Label>
                <Label className="text-2xl font-bold">
                  {sumTotalFreeDrinks}
                </Label>
                <div className="flex items-center gap-2">
                  <RevenueStreamIcon value={selectedRevenueStream} />
                  <Label className="text-muted-foreground">Umsatz</Label>
                </div>
              </div>

              {/* Expenses range */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Ausgaben</Label>
                <Label className="text-2xl font-bold">
                  {expensesRange ? sumRangeExpenses : '...'}
                </Label>
                <Label className="text-muted-foreground">Zeitraum</Label>
                {rangeExpenseSums && rangeExpenseSums.unassignedCents > 0 && (
                  <Label className="text-muted-foreground text-xs">
                    + {centsToEuro(rangeExpenseSums.unassignedCents)}€ Ausgaben
                    ohne Gruppe, nicht abgezogen
                  </Label>
                )}
              </div>

              {/* Profit range */}
              <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                <Label className="text-base">Gewinn</Label>
                <Label className="text-2xl font-bold">
                  {ordersRange && expensesRange ? sumRangeProfit : '...'}
                </Label>
                <Label className="text-muted-foreground">
                  Umsatz - Ausgaben
                </Label>
              </div>

              {isAdmin && (
                <>
                  {/* SumUp fees */}
                  <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                    <Label className="text-base">SumUp Gebühren</Label>
                    <Label className="text-2xl font-bold">
                      {sumupPayouts
                        ? sumupPayouts.fee_complete
                          ? centsToEuro(sumupPayouts.fee_cents) + '€'
                          : '—'
                        : '...'}
                    </Label>
                    <Label className="text-muted-foreground">
                      Terminal & Online
                    </Label>
                  </div>

                  {/* SumUp net */}
                  <div className="grid grid-cols-1 gap-1 rounded-lg border p-2">
                    <Label className="text-base">Nettoumsatz</Label>
                    <Label className="text-2xl font-bold">
                      {sumupPayouts
                        ? sumupPayouts.fee_complete
                          ? centsToEuro(sumupPayouts.net_cents) + '€'
                          : '—'
                        : '...'}
                    </Label>
                    <Label className="text-muted-foreground">
                      SumUp Umsatz - Gebühren
                    </Label>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Charts (collapsed by default) */}
        {ordersRange && rangeStreamExpenses && (
          <StatisticCharts
            orders={ordersRange}
            expenses={rangeStreamExpenses}
            range={range}
          />
        )}

        {ordersRange && (
          <PDFDownloadLink
            document={
              <OrdersPDF
                filteredData={ordersRange}
                dateRangeLabel={rangeLabel}
                sumTotalTurnover={sumTotalTurnover}
                sumTotalCash={sumTotalCash}
                sumTotalPayPal={sumTotalPayPal}
                sumTotalTerminal={sumTotalTerminal}
                sumTotalCafeCard={sumTotalCafeCard}
                sumTotalFreeDrinks={sumTotalFreeDrinks}
                sumTotalOnline={sumTotalOnline}
                sumExpenses={sumRangeExpenses}
                profit={sumRangeProfit}
              />
            }
            fileName={pdfFileName}
            className="w-30 ml-auto mt-2"
          >
            {({ loading }) =>
              loading ? (
                <Button className="ml-auto">
                  Loading PDF <FileTextIcon className="ml-2" />
                </Button>
              ) : (
                <Button className="ml-auto">
                  Download PDF <FileTextIcon className="ml-2" />
                </Button>
              )
            }
          </PDFDownloadLink>
        )}

        {/* Table */}
        {ordersRange && <OrderTable filteredData={ordersRange} />}

        {ordersRange && isAdmin && (
          <div className="my-4 mr-auto flex items-center space-x-2">
            <Switch
              id="load-orders"
              checked={showAllOrders}
              onCheckedChange={() => {
                setShowAllOrders(!showAllOrders)
              }}
            />
            <Label htmlFor="load-orders">
              Alle Bestellungen ({rangeLabel}) Laden
            </Label>
          </div>
        )}
      </div>
      {showAllOrders && isAdmin && (
        <Open
          startDate={convertToSupabaseDate(getStartOfDayFromDate(range.from))}
          endDate={convertToSupabaseDate(getEndOfDayFromDate(range.to))}
          currentUrlPage={userName === 'Ronny' ? 'Ronny' : 'statistic'}
          paymentPage={false}
        ></Open>
      )}
    </>
  )
}

export default StatisticPage
