import {
  type AllProductsFilters,
  DEFAULT_ALL_PRODUCTS_FILTERS,
  type ProductFlag,
  type ProductMenuFilter,
  type ProductSort,
  type ProductStatusFilter,
  type ProductStockFilter,
} from '@/data/allProductsFilterStore'
import { type Product } from '@/data/useProducts'
import { type ProductExtra, type Variation } from '@/lib/customTypes'

// Ab diesem Bestand (inkl.) gilt ein Produkt mit Bestandsführung als "niedrig"
export const LOW_STOCK_THRESHOLD = 5

export const STATUS_LABELS: Record<ProductStatusFilter, string> = {
  all: 'Alle',
  active: 'Aktiv',
  paused: 'Pausiert',
}

export const MENU_LABELS: Record<ProductMenuFilter, string> = {
  all: 'Alle',
  visible: 'Sichtbar',
  hidden: 'Versteckt',
}

export const STOCK_LABELS: Record<ProductStockFilter, string> = {
  all: 'Alle',
  tracked: 'Mit Bestand',
  low: `Niedrig (≤ ${LOW_STOCK_THRESHOLD})`,
  out: 'Ausverkauft',
}

export const FLAG_LABELS: Record<ProductFlag, string> = {
  advertisement: 'Werbung',
  cafe_card: 'Café-Karte',
  with_options: 'Mit Optionen',
  with_extras: 'Mit Extras',
  no_image: 'Ohne Bild',
}

export const SORT_LABELS: Record<ProductSort, string> = {
  'name-asc': 'Name A–Z',
  'name-desc': 'Name Z–A',
  'price-asc': 'Preis aufsteigend',
  'price-desc': 'Preis absteigend',
  newest: 'Neueste zuerst',
  oldest: 'Älteste zuerst',
}

const options = (p: Product) => (p.options as Variation[] | null) ?? []
const extras = (p: Product) => (p.extras as ProductExtra[] | null) ?? []

// Same rule as ProductCard/ProductListRow: split products show the cheapest option
export const effectivePrice = (p: Product): number => {
  const opts = options(p)
  if (p.menu_split_options && opts.length > 0) {
    const min = Math.min(...opts.map((o) => parseFloat(o.price)))
    if (!Number.isNaN(min)) return min
  }
  return p.price
}

const normalize = (s: string) => s.toLocaleLowerCase('de-DE').trim()

export const matchesSearch = (p: Product, searchTerm: string): boolean => {
  const term = normalize(searchTerm)
  if (!term) return true
  const haystack = [
    p.name,
    p.category,
    p.short_description ?? '',
    p.description ?? '',
    ...options(p).map((o) => o.name),
    ...extras(p).map((e) => e.name),
  ]
  return haystack.some((s) => normalize(s).includes(term))
}

const matchesFlag = (p: Product, flag: ProductFlag): boolean => {
  switch (flag) {
    case 'advertisement':
      return p.advertisement || p.only_advertisement_screen
    case 'cafe_card':
      return p.is_cafe_card
    case 'with_options':
      return options(p).length > 0
    case 'with_extras':
      return extras(p).length > 0
    case 'no_image':
      return !p.images?.length
  }
}

const matchesStock = (p: Product, stock: ProductStockFilter): boolean => {
  if (stock === 'all') return true
  if (p.stock === null) return false
  if (stock === 'tracked') return true
  if (stock === 'out') return p.stock <= 0
  return p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD
}

// Everything except categories and search, so category counts can reuse it
export const matchesAttributes = (p: Product, f: AllProductsFilters): boolean =>
  (f.status === 'all' || p.paused === (f.status === 'paused')) &&
  (f.menu === 'all' || p.show_on_menu === (f.menu === 'visible')) &&
  matchesStock(p, f.stock) &&
  f.flags.every((flag) => matchesFlag(p, flag))

const compare = (sort: ProductSort) => {
  const byName = (a: Product, b: Product) =>
    a.name.localeCompare(b.name, 'de-DE', { sensitivity: 'base' })
  switch (sort) {
    case 'name-asc':
      return byName
    case 'name-desc':
      return (a: Product, b: Product) => byName(b, a)
    case 'price-asc':
      return (a: Product, b: Product) =>
        effectivePrice(a) - effectivePrice(b) || byName(a, b)
    case 'price-desc':
      return (a: Product, b: Product) =>
        effectivePrice(b) - effectivePrice(a) || byName(a, b)
    case 'newest':
      return (a: Product, b: Product) =>
        b.created_at.localeCompare(a.created_at) || byName(a, b)
    case 'oldest':
      return (a: Product, b: Product) =>
        a.created_at.localeCompare(b.created_at) || byName(a, b)
  }
}

export const filterAndSortProducts = (
  products: Product[],
  f: AllProductsFilters,
  searchTerm: string,
): Product[] =>
  products
    .filter(
      (p) =>
        (f.categories.length === 0 || f.categories.includes(p.category)) &&
        matchesAttributes(p, f) &&
        matchesSearch(p, searchTerm),
    )
    .sort(compare(f.sort))

// Products per category that would show if that category were selected
export const countByCategory = (
  products: Product[],
  f: AllProductsFilters,
  searchTerm: string,
): Record<string, number> => {
  const counts: Record<string, number> = {}
  for (const p of products) {
    if (matchesAttributes(p, f) && matchesSearch(p, searchTerm)) {
      counts[p.category] = (counts[p.category] ?? 0) + 1
    }
  }
  return counts
}

// Number of active filter groups (sort doesn't count as a filter)
export const activeFilterCount = (f: AllProductsFilters): number =>
  f.categories.length +
  (f.status !== 'all' ? 1 : 0) +
  (f.menu !== 'all' ? 1 : 0) +
  (f.stock !== 'all' ? 1 : 0) +
  f.flags.length

export const resetFilters = (f: AllProductsFilters): AllProductsFilters => ({
  ...DEFAULT_ALL_PRODUCTS_FILTERS,
  sort: f.sort,
})
