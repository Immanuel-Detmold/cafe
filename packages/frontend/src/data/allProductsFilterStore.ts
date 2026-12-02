// Geräte-lokale Filter der Seite "Alle Produkte" (/admin/all-products).
// Im localStorage, da es eine reine Anzeige-Vorliebe pro Gerät ist. Der Suchtext
// wird bewusst nicht gespeichert.

export type ProductStatusFilter = 'all' | 'active' | 'paused'
export type ProductMenuFilter = 'all' | 'visible' | 'hidden'
export type ProductStockFilter = 'all' | 'tracked' | 'low' | 'out'
export type ProductFlag =
  | 'advertisement'
  | 'cafe_card'
  | 'with_options'
  | 'with_extras'
  | 'no_image'
export type ProductSort =
  | 'name-asc'
  | 'name-desc'
  | 'price-asc'
  | 'price-desc'
  | 'newest'
  | 'oldest'

export type AllProductsFilters = {
  categories: string[]
  status: ProductStatusFilter
  menu: ProductMenuFilter
  stock: ProductStockFilter
  flags: ProductFlag[]
  sort: ProductSort
}

export const DEFAULT_ALL_PRODUCTS_FILTERS: AllProductsFilters = {
  categories: [],
  status: 'all',
  menu: 'all',
  stock: 'all',
  flags: [],
  sort: 'name-asc',
}

const STORAGE_KEY = 'cafe-all-products-filters'
// Vorgänger-Key (nur Kategorien), wird beim ersten Lesen übernommen
const LEGACY_CATEGORIES_KEY = 'selectedCategoriesAllProducts'

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((v) => typeof v === 'string')

const pick = <T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T => (allowed.includes(value as T) ? (value as T) : fallback)

const FLAGS: readonly ProductFlag[] = [
  'advertisement',
  'cafe_card',
  'with_options',
  'with_extras',
  'no_image',
]

export const getAllProductsFilters = (): AllProductsFilters => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const legacy = localStorage.getItem(LEGACY_CATEGORIES_KEY)
      const categories: unknown = legacy ? JSON.parse(legacy) : []
      return {
        ...DEFAULT_ALL_PRODUCTS_FILTERS,
        categories: isStringArray(categories) ? categories : [],
      }
    }
    const parsed = JSON.parse(raw) as Partial<Record<string, unknown>>
    const d = DEFAULT_ALL_PRODUCTS_FILTERS
    return {
      categories: isStringArray(parsed.categories) ? parsed.categories : [],
      status: pick(parsed.status, ['all', 'active', 'paused'], d.status),
      menu: pick(parsed.menu, ['all', 'visible', 'hidden'], d.menu),
      stock: pick(parsed.stock, ['all', 'tracked', 'low', 'out'], d.stock),
      flags: isStringArray(parsed.flags)
        ? (parsed.flags.filter((f) =>
            FLAGS.includes(f as ProductFlag),
          ) as ProductFlag[])
        : [],
      sort: pick(
        parsed.sort,
        [
          'name-asc',
          'name-desc',
          'price-asc',
          'price-desc',
          'newest',
          'oldest',
        ],
        d.sort,
      ),
    }
  } catch {
    return DEFAULT_ALL_PRODUCTS_FILTERS
  }
}

export const setAllProductsFilters = (value: AllProductsFilters): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
    localStorage.removeItem(LEGACY_CATEGORIES_KEY)
  } catch {
    /* ignore */
  }
}
