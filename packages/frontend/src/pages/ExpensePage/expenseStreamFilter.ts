// Expenses per Umsatzgruppe (Expense.revenue_stream_id, NULL = "Alle Gruppen").
// With a group selected only that group's expenses count; the "Alle Gruppen"
// expenses are reported separately and are not subtracted from its profit.

type StreamExpense = { price: number; revenue_stream_id: number | null }

// undefined = no group selected -> all expenses
export const filterExpensesByStream = <T extends StreamExpense>(
  expenses: T[],
  revenueStreamId?: number,
): T[] =>
  revenueStreamId === undefined
    ? expenses
    : expenses.filter((e) => e.revenue_stream_id === revenueStreamId)

export const getExpenseSumsByStream = (
  expenses: StreamExpense[],
  revenueStreamId?: number,
): { countedCents: number; unassignedCents: number } => {
  const sum = (list: StreamExpense[]) =>
    list.reduce((total, e) => total + e.price, 0)
  return {
    countedCents: sum(filterExpensesByStream(expenses, revenueStreamId)),
    unassignedCents:
      revenueStreamId === undefined
        ? 0
        : sum(expenses.filter((e) => e.revenue_stream_id === null)),
  }
}
