import {
  type AllProductsFilters,
  getAllProductsFilters,
  setAllProductsFilters,
} from '@/data/allProductsFilterStore'
import {
  type AllProductsView,
  getAllProductsView,
  setAllProductsView,
} from '@/data/allProductsViewStore'
import { useProductCategories } from '@/data/useProductCategories'
import { useProductsQuery } from '@/data/useProducts'
import { ProductWithVariations } from '@/lib/customTypes'
import { cn } from '@/lib/utils'
import {
  LayoutGridIcon,
  ListIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import ProductCard from '@/components/ProductCard'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'

import { groupProductsToCategories } from '../NewOrder/utilityFunctions/groupProductsToCategories'
import {
  ActiveFilterChips,
  AllProductsFilterPanel,
  AllProductsFilterSheet,
} from './AllProductsFilter'
import ProductListRow from './ProductListRow'
import {
  activeFilterCount,
  countByCategory,
  filterAndSortProducts,
  resetFilters,
} from './allProductsFilterLogic'

const AllProducts = () => {
  // States
  const [searchTerm, setSearchTerm] = useState('')
  const [filters, setFilters] = useState<AllProductsFilters>(
    getAllProductsFilters,
  )
  const [view, setView] = useState<AllProductsView>(getAllProductsView)
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  // Desktop sidebar: sticks below the header and fits the scroll container
  const [sidebarBox, setSidebarBox] = useState({ top: 0, maxHeight: 0 })

  // Refs (category quick-jump bar)
  const headerRef = useRef<HTMLDivElement>(null)
  const chipBarRef = useRef<HTMLDivElement>(null)
  const sectionRefs = useRef(new Map<string, HTMLDivElement>())
  const chipRefs = useRef(new Map<string, HTMLButtonElement>())

  // Data: load all products once, filter/search/sort on the client
  const { data: products, error } = useProductsQuery({ searchTerm: '' })
  const { data: dataCategories } = useProductCategories()

  // Hooks
  const navigate = useNavigate()

  const allProducts = useMemo(() => products ?? [], [products])
  const filteredProducts = useMemo(
    () => filterAndSortProducts(allProducts, filters, searchTerm),
    [allProducts, filters, searchTerm],
  )
  const categoryCounts = useMemo(
    () => countByCategory(allProducts, filters, searchTerm),
    [allProducts, filters, searchTerm],
  )

  // Grouped Products by Category (order within a category = chosen sort)
  let groupedProducts_filtered = undefined
  if (dataCategories && products) {
    groupedProducts_filtered = groupProductsToCategories(
      dataCategories,
      filteredProducts as ProductWithVariations[],
    )
  }

  const updateFilters = (next: AllProductsFilters) => {
    setFilters(next)
    setAllProductsFilters(next)
  }

  const toggleView = () => {
    const next = view === 'grid' ? 'list' : 'grid'
    setView(next)
    setAllProductsView(next)
  }

  const categoryNames = groupedProducts_filtered
    ? Object.keys(groupedProducts_filtered)
    : []
  const categoryKey = categoryNames.join('|')

  const filterPanelProps = {
    filters,
    onChange: updateFilters,
    categories: dataCategories ?? [],
    categoryCounts,
  }

  // Jump to a category: scroll its section just below the sticky header.
  const jumpToCategory = (category: string) => {
    const section = sectionRefs.current.get(category)
    if (!section) return
    section.style.scrollMarginTop = `${(headerRef.current?.offsetHeight ?? 0) + 8}px`
    section.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setActiveCategory(category)
  }

  // Use Effects

  // Highlight the category currently under the sticky header. The admin layout
  // scrolls inside a container (Navigation.tsx), not the window.
  useEffect(() => {
    const header = headerRef.current
    const scroller = header?.parentElement
    if (!header || !scroller || !categoryKey) return

    const update = () => {
      const limit = header.getBoundingClientRect().bottom + 16
      const names = categoryKey.split('|')
      let current: string | null = names[0] ?? null
      for (const category of names) {
        const el = sectionRefs.current.get(category)
        if (el && el.getBoundingClientRect().top <= limit) current = category
      }
      setActiveCategory(current)
    }
    update()
    scroller.addEventListener('scroll', update, { passive: true })
    return () => scroller.removeEventListener('scroll', update)
  }, [categoryKey, view])

  // Keep the active chip visible in the horizontally scrolling bar.
  useEffect(() => {
    const bar = chipBarRef.current
    const chip = activeCategory ? chipRefs.current.get(activeCategory) : null
    if (!bar || !chip) return
    const left = chip.offsetLeft - bar.offsetLeft
    if (
      left < bar.scrollLeft ||
      left + chip.offsetWidth > bar.scrollLeft + bar.clientWidth
    ) {
      bar.scrollTo({ left: left - 16, behavior: 'smooth' })
    }
  }, [activeCategory])

  // Size the desktop filter sidebar to the space below the sticky header.
  useEffect(() => {
    const header = headerRef.current
    const scroller = header?.parentElement
    if (!header || !scroller) return

    const measure = () => {
      const top = header.offsetHeight + 8
      setSidebarBox({
        top,
        maxHeight: Math.max(200, scroller.clientHeight - top - 8),
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(header)
    observer.observe(scroller)
    return () => observer.disconnect()
  }, [])

  const isFiltered = activeFilterCount(filters) > 0 || searchTerm.trim() !== ''

  return (
    <>
      {error && <div>{JSON.stringify(error)}</div>}

      <div
        ref={headerRef}
        className="header bg-background sticky top-0 z-50 pb-1 pt-2"
      >
        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="text-muted-foreground pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2" />
            <Input
              className="pl-8 pr-8"
              placeholder="Produkt suchen…"
              aria-label="Produkt suchen"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value)
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="text-muted-foreground hover:text-foreground absolute right-2 top-1/2 -translate-y-1/2 p-0.5"
                aria-label="Suche leeren"
              >
                <XIcon className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Mobile: filter sheet (desktop has the sidebar) */}
          <div className="lg:hidden">
            <AllProductsFilterSheet
              {...filterPanelProps}
              resultCount={filteredProducts.length}
            />
          </div>

          {/* Rarely used actions: view switch + trash (keeps the bar narrow) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0"
                aria-label="Weitere Optionen"
                title="Weitere Optionen"
              >
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={toggleView}>
                {view === 'grid' ? (
                  <ListIcon className="mr-2 h-4 w-4" />
                ) : (
                  <LayoutGridIcon className="mr-2 h-4 w-4" />
                )}
                {view === 'grid'
                  ? 'Als Liste anzeigen'
                  : 'Als Kacheln anzeigen'}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => navigate('/admin/all-products/deleted')}
              >
                <Trash2Icon className="mr-2 h-4 w-4" />
                Papierkorb
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="default"
            className="shrink-0 px-2.5 sm:px-4"
            onClick={() => {
              navigate('/admin/create-product')
            }}
            title="Neues Produkt"
            aria-label="Neues Produkt"
          >
            <PlusIcon className="h-5 w-5 sm:mr-1 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Neues Produkt</span>
          </Button>
        </div>

        {/* Category quick-jump bar */}
        {categoryNames.length > 1 && (
          <div
            ref={chipBarRef}
            className="-mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {categoryNames.map((category) => (
              <button
                key={category}
                type="button"
                ref={(el) => {
                  if (el) chipRefs.current.set(category, el)
                  else chipRefs.current.delete(category)
                }}
                onClick={() => jumpToCategory(category)}
                className={cn(
                  'shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-sm transition-colors',
                  activeCategory === category
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'hover:bg-muted',
                )}
              >
                {category}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="lg:flex lg:items-start lg:gap-6">
        {/* Desktop: always visible filter sidebar */}
        <aside
          className="hidden w-64 shrink-0 overflow-y-auto rounded-lg border p-4 lg:sticky lg:mt-2 lg:block"
          style={{ top: sidebarBox.top, maxHeight: sidebarBox.maxHeight }}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Filter</h2>
            {activeFilterCount(filters) > 0 && (
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground text-xs underline-offset-2 hover:underline"
                onClick={() => updateFilters(resetFilters(filters))}
              >
                Zurücksetzen
              </button>
            )}
          </div>
          <AllProductsFilterPanel {...filterPanelProps} />
        </aside>

        <div className="min-w-0 flex-1">
          {products && (
            <div className="mb-2 mt-2">
              <ActiveFilterChips
                filters={filters}
                onChange={updateFilters}
                resultCount={filteredProducts.length}
                totalCount={allProducts.length}
              />
            </div>
          )}

          {products && filteredProducts.length === 0 && (
            <div className="text-muted-foreground flex flex-col items-center gap-3 py-16 text-center">
              <p>Keine Produkte gefunden.</p>
              {isFiltered && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchTerm('')
                    updateFilters(resetFilters(filters))
                  }}
                >
                  Suche & Filter zurücksetzen
                </Button>
              )}
            </div>
          )}

          {groupedProducts_filtered && (
            <div>
              {Object.entries(groupedProducts_filtered).map(
                ([category, products]) => (
                  <div
                    key={category}
                    className="mb-4"
                    ref={(el) => {
                      if (el) sectionRefs.current.set(category, el)
                      else sectionRefs.current.delete(category)
                    }}
                  >
                    {/* Category Title */}
                    <h2
                      className={
                        view === 'list'
                          ? 'mb-1 text-lg font-bold'
                          : 'mb-2 text-xl font-bold'
                      }
                    >
                      {category}
                      <span className="text-muted-foreground ml-2 text-sm font-normal">
                        {products.length}
                      </span>
                    </h2>

                    {view === 'list' ? (
                      /* Compact List */
                      <div className="divide-y overflow-hidden rounded-md border">
                        {products.map((product) => (
                          <ProductListRow
                            key={product.id}
                            product={product}
                            onClick={() => {
                              navigate('/admin/all-products/' + product.id)
                            }}
                          />
                        ))}
                      </div>
                    ) : (
                      /* Products Grid */
                      <div className="grid grid-cols-3 gap-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                        {products.map((product) => (
                          <div
                            key={product.id}
                            className="max-w-60 cursor-pointer"
                            onClick={() => {
                              navigate('/admin/all-products/' + product.id)
                            }}
                          >
                            <ProductCard product={product} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ),
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default AllProducts
