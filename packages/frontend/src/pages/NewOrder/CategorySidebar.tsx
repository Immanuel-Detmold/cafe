import { type Category } from '@/data/useProductCategories'
import { cn } from '@/lib/utils'
import { useEffect, useRef } from 'react'

export type CategoryNavProps = {
  /** Count for "Alle" (all unfiltered products) */
  totalProductCount: number
  dataCategories: Category[] | undefined
  productCountByCategory: Record<string, number>
  colorMap: Record<string, string>
  selectedCategories: string[]
  /** null => "Alle" (no filter) */
  onSelectCategory: (category: string | null) => void
}

const FALLBACK_COLOR = '#f59e0b'

/** Categories shown in the sidebar / chip bar: no "Werbung", none without products */
const navCategories = (
  dataCategories: Category[] | undefined,
  productCountByCategory: Record<string, number>,
) =>
  dataCategories?.filter(
    (category) =>
      category.category !== 'Werbung' &&
      (productCountByCategory[category.category] ?? 0) > 0,
  ) ?? []

const Dot = ({ color }: { color: string | undefined }) => (
  <span
    aria-hidden
    className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/15"
    style={{ backgroundColor: color ?? FALLBACK_COLOR }}
  />
)

/** Single-select category list — only on wide screens (tablet+) */
const CategorySidebar = ({
  totalProductCount,
  dataCategories,
  productCountByCategory,
  colorMap,
  selectedCategories,
  onSelectCategory,
}: CategoryNavProps) => {
  const items: { key: string | null; label: string; count: number }[] = [
    { key: null, label: 'Alle', count: totalProductCount },
    ...navCategories(dataCategories, productCountByCategory).map((c) => ({
      key: c.category,
      label: c.category,
      count: productCountByCategory[c.category] ?? 0,
    })),
  ]

  return (
    <aside className="hidden shrink-0 md:block md:w-44 lg:w-48 xl:w-52">
      <nav
        aria-label="Kategorien"
        className="sticky top-0 max-h-[calc(var(--neworder-h,100vh)-0.5rem)] space-y-0.5 overflow-y-auto pb-2 pt-2"
      >
        <p className="text-muted-foreground px-3 pb-1 pt-1 text-xs font-medium uppercase tracking-wider">
          Kategorien
        </p>
        {items.map((item) => {
          const isSelected =
            item.key === null
              ? selectedCategories.length === 0
              : selectedCategories[0] === item.key
          return (
            <button
              key={item.key ?? '__all'}
              type="button"
              aria-current={isSelected ? 'true' : undefined}
              onClick={() => onSelectCategory(item.key)}
              className={cn(
                'flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                'focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-2',
                isSelected
                  ? 'bg-primary text-primary-foreground font-semibold shadow-sm'
                  : 'text-foreground/80 hover:bg-muted hover:text-foreground',
              )}
            >
              {item.key === null ? (
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-current opacity-60"
                />
              ) : (
                <Dot color={colorMap[item.key]} />
              )}
              <span className="min-w-0 flex-1 break-words leading-snug">
                {item.label}
              </span>
              <span
                className={cn(
                  'shrink-0 text-xs tabular-nums',
                  isSelected
                    ? 'text-primary-foreground/80'
                    : 'text-muted-foreground',
                )}
              >
                {item.count}
              </span>
            </button>
          )
        })}
      </nav>
    </aside>
  )
}

/** Horizontally scrolling single-select category chips — phones only */
export const CategoryChipBar = ({
  totalProductCount,
  dataCategories,
  productCountByCategory,
  colorMap,
  selectedCategories,
  onSelectCategory,
}: CategoryNavProps) => {
  const barRef = useRef<HTMLDivElement>(null)
  const chipRefs = useRef(new Map<string, HTMLButtonElement>())
  const activeKey =
    selectedCategories.length === 0 ? '__all' : selectedCategories[0] ?? ''

  // Keep the selected chip visible in the horizontally scrolling bar.
  useEffect(() => {
    const bar = barRef.current
    const chip = chipRefs.current.get(activeKey)
    if (!bar || !chip) return
    const left = chip.offsetLeft - bar.offsetLeft
    if (
      left < bar.scrollLeft ||
      left + chip.offsetWidth > bar.scrollLeft + bar.clientWidth
    ) {
      bar.scrollTo({ left: left - 16, behavior: 'smooth' })
    }
  }, [activeKey])

  const items: { key: string | null; label: string; count: number }[] = [
    { key: null, label: 'Alle', count: totalProductCount },
    ...navCategories(dataCategories, productCountByCategory).map((c) => ({
      key: c.category,
      label: c.category,
      count: productCountByCategory[c.category] ?? 0,
    })),
  ]

  return (
    <div
      ref={barRef}
      role="toolbar"
      aria-label="Kategorien"
      className="-mx-8 flex gap-2 overflow-x-auto px-8 pb-2 pt-1 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
    >
      {items.map((item) => {
        const key = item.key ?? '__all'
        const isSelected = key === activeKey
        return (
          <button
            key={key}
            type="button"
            ref={(el) => {
              if (el) chipRefs.current.set(key, el)
              else chipRefs.current.delete(key)
            }}
            aria-pressed={isSelected}
            onClick={() => onSelectCategory(item.key)}
            className={cn(
              'flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors',
              isSelected
                ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                : 'bg-card hover:bg-muted',
            )}
          >
            {item.key !== null && <Dot color={colorMap[item.key]} />}
            {item.label}
            <span
              className={cn(
                'text-xs tabular-nums',
                isSelected
                  ? 'text-primary-foreground/80'
                  : 'text-muted-foreground',
              )}
            >
              {item.count}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export default CategorySidebar
