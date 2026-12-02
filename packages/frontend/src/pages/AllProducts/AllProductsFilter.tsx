import {
  type AllProductsFilters,
  type ProductFlag,
  type ProductSort,
} from '@/data/allProductsFilterStore'
import { type Category } from '@/data/useProductCategories'
import { cn } from '@/lib/utils'
import { SlidersHorizontalIcon, XIcon } from 'lucide-react'
import { type ReactNode, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'

import {
  FLAG_LABELS,
  MENU_LABELS,
  SORT_LABELS,
  STATUS_LABELS,
  STOCK_LABELS,
  activeFilterCount,
  resetFilters,
} from './allProductsFilterLogic'

type PanelProps = {
  filters: AllProductsFilters
  onChange: (next: AllProductsFilters) => void
  categories: Category[]
  categoryCounts: Record<string, number>
}

// ---------- small building blocks ----------

const Chip = ({
  active,
  onClick,
  children,
  dimmed,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
  dimmed?: boolean
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={cn(
      'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition-colors',
      active
        ? 'border-primary bg-primary text-primary-foreground'
        : 'bg-background hover:bg-muted',
      dimmed && !active && 'opacity-50',
    )}
  >
    {children}
  </button>
)

function Segmented<T extends string>({
  value,
  labels,
  onChange,
}: {
  value: T
  labels: Record<T, string>
  onChange: (value: T) => void
}) {
  return (
    <div className="bg-muted flex rounded-md p-0.5">
      {(Object.keys(labels) as T[]).map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          aria-pressed={value === key}
          className={cn(
            'flex-1 whitespace-nowrap rounded px-2 py-1 text-xs font-medium transition-colors sm:text-sm lg:text-xs xl:text-sm',
            value === key
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {labels[key]}
        </button>
      ))}
    </div>
  )
}

const Section = ({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) => (
  <section className="space-y-2">
    <div className="flex items-center justify-between">
      <h3 className="text-muted-foreground text-xs font-semibold uppercase tracking-wide">
        {title}
      </h3>
      {action}
    </div>
    {children}
  </section>
)

const toggle = <T,>(list: T[], value: T): T[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value]

// ---------- full panel (desktop sidebar + mobile sheet) ----------

export const AllProductsFilterPanel = ({
  filters,
  onChange,
  categories,
  categoryCounts,
}: PanelProps) => {
  const set = (patch: Partial<AllProductsFilters>) =>
    onChange({ ...filters, ...patch })

  return (
    <div className="space-y-5">
      <Section title="Sortierung">
        <Select
          value={filters.sort}
          onValueChange={(v) => set({ sort: v as ProductSort })}
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(SORT_LABELS) as ProductSort[]).map((key) => (
              <SelectItem key={key} value={key}>
                {SORT_LABELS[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Section>

      <Section
        title="Kategorie"
        action={
          filters.categories.length > 0 && (
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground text-xs underline-offset-2 hover:underline"
              onClick={() => set({ categories: [] })}
            >
              Alle
            </button>
          )
        }
      >
        <div className="flex flex-wrap gap-1.5">
          {categories.map(({ category }) => {
            const count = categoryCounts[category] ?? 0
            const active = filters.categories.includes(category)
            return (
              <Chip
                key={category}
                active={active}
                dimmed={count === 0}
                onClick={() =>
                  set({ categories: toggle(filters.categories, category) })
                }
              >
                {category}
                <span
                  className={cn(
                    'text-xs tabular-nums',
                    active ? 'opacity-80' : 'text-muted-foreground',
                  )}
                >
                  {count}
                </span>
              </Chip>
            )
          })}
        </div>
      </Section>

      <Section title="Status">
        <Segmented
          value={filters.status}
          labels={STATUS_LABELS}
          onChange={(status) => set({ status })}
        />
      </Section>

      <Section title="Speisekarte">
        <Segmented
          value={filters.menu}
          labels={MENU_LABELS}
          onChange={(menu) => set({ menu })}
        />
      </Section>

      <Section title="Bestand">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(STOCK_LABELS) as (keyof typeof STOCK_LABELS)[])
            .filter((key) => key !== 'all')
            .map((key) => (
              <Chip
                key={key}
                active={filters.stock === key}
                onClick={() =>
                  set({ stock: filters.stock === key ? 'all' : key })
                }
              >
                {STOCK_LABELS[key]}
              </Chip>
            ))}
        </div>
      </Section>

      <Section title="Merkmale">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(FLAG_LABELS) as ProductFlag[]).map((flag) => (
            <Chip
              key={flag}
              active={filters.flags.includes(flag)}
              onClick={() => set({ flags: toggle(filters.flags, flag) })}
            >
              {FLAG_LABELS[flag]}
            </Chip>
          ))}
        </div>
      </Section>
    </div>
  )
}

// ---------- mobile: button + bottom sheet ----------

export const AllProductsFilterSheet = (
  props: PanelProps & { resultCount: number },
) => {
  const [open, setOpen] = useState(false)
  const count = activeFilterCount(props.filters)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="relative shrink-0"
          aria-label="Filter"
          title="Filter"
        >
          <SlidersHorizontalIcon className="h-5 w-5" />
          {count > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-600 px-1 text-xs font-semibold text-white">
              {count}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="flex max-h-[85dvh] flex-col gap-0 rounded-t-xl p-0"
      >
        <div className="border-b px-4 py-3">
          <SheetTitle className="text-base">Filter & Sortierung</SheetTitle>
          <SheetDescription className="sr-only">
            Produkte nach Kategorie, Status, Speisekarte, Bestand und Merkmalen
            filtern.
          </SheetDescription>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <AllProductsFilterPanel {...props} />
        </div>
        <div className="flex gap-2 border-t px-4 py-3">
          <Button
            variant="outline"
            className="flex-1"
            disabled={count === 0}
            onClick={() => props.onChange(resetFilters(props.filters))}
          >
            Zurücksetzen
          </Button>
          <Button className="flex-[2]" onClick={() => setOpen(false)}>
            {props.resultCount}{' '}
            {props.resultCount === 1 ? 'Produkt' : 'Produkte'} anzeigen
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

// ---------- active filters as removable chips ----------

export const ActiveFilterChips = ({
  filters,
  onChange,
  resultCount,
  totalCount,
}: {
  filters: AllProductsFilters
  onChange: (next: AllProductsFilters) => void
  resultCount: number
  totalCount: number
}) => {
  const set = (patch: Partial<AllProductsFilters>) =>
    onChange({ ...filters, ...patch })

  const chips: { key: string; label: string; remove: () => void }[] = [
    ...filters.categories.map((c) => ({
      key: `cat-${c}`,
      label: c,
      remove: () =>
        set({ categories: filters.categories.filter((x) => x !== c) }),
    })),
    ...(filters.status !== 'all'
      ? [
          {
            key: 'status',
            label: STATUS_LABELS[filters.status],
            remove: () => set({ status: 'all' }),
          },
        ]
      : []),
    ...(filters.menu !== 'all'
      ? [
          {
            key: 'menu',
            label: `Speisekarte: ${MENU_LABELS[filters.menu]}`,
            remove: () => set({ menu: 'all' }),
          },
        ]
      : []),
    ...(filters.stock !== 'all'
      ? [
          {
            key: 'stock',
            label: STOCK_LABELS[filters.stock],
            remove: () => set({ stock: 'all' }),
          },
        ]
      : []),
    ...filters.flags.map((f) => ({
      key: `flag-${f}`,
      label: FLAG_LABELS[f],
      remove: () => set({ flags: filters.flags.filter((x) => x !== f) }),
    })),
  ]

  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground shrink-0 text-xs tabular-nums sm:text-sm">
        {resultCount === totalCount
          ? `${totalCount} Produkte`
          : `${resultCount} von ${totalCount}`}
      </span>
      {chips.length > 0 && (
        <div className="-my-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-1 lg:flex-wrap lg:overflow-visible">
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.remove}
              className="bg-muted hover:bg-muted/70 inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
              aria-label={`Filter ${chip.label} entfernen`}
            >
              {chip.label}
              <XIcon className="h-3 w-3" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => onChange(resetFilters(filters))}
            className="text-muted-foreground hover:text-foreground shrink-0 text-xs underline-offset-2 hover:underline"
          >
            Zurücksetzen
          </button>
        </div>
      )}
    </div>
  )
}
