import {
  type AllProductsFilters,
  DEFAULT_ALL_PRODUCTS_FILTERS,
} from '@/data/allProductsFilterStore'
import { type Product } from '@/data/useProducts'
import {
  activeFilterCount,
  countByCategory,
  effectivePrice,
  filterAndSortProducts,
} from '@/pages/AllProducts/allProductsFilterLogic'
import { describe, expect, it } from 'vitest'

const make = (overrides: Partial<Product>): Product => ({
  advertisement: false,
  category: 'Kuchen',
  consumption: null,
  created_at: '2026-01-01T00:00:00Z',
  deleted: false,
  description: null,
  extras: [],
  id: 1,
  image: null,
  images: ['a.jpg'],
  is_cafe_card: false,
  menu_split_options: false,
  method: null,
  name: 'Produkt',
  only_advertisement_screen: false,
  options: [],
  paused: false,
  price: 300,
  short_description: null,
  show_consumption: false,
  show_on_menu: true,
  show_stock_colors: false,
  show_stock_menu: false,
  stock: null,
  user_id: null,
  ...overrides,
})

const products: Product[] = [
  make({ id: 1, name: 'Apfelkuchen', price: 350, stock: 3 }),
  make({ id: 2, name: 'Cappuccino', category: 'Kaffee', price: 280 }),
  make({
    id: 3,
    name: 'Brownie',
    paused: true,
    show_on_menu: false,
    images: null,
    stock: 0,
    created_at: '2026-06-01T00:00:00Z',
  }),
  make({
    id: 4,
    name: 'Latte',
    category: 'Kaffee',
    price: 500,
    menu_split_options: true,
    options: [
      { id: 'a', name: 'Hafermilch', price: '200' },
      { id: 'b', name: 'Vollmilch', price: '150' },
    ],
  }),
]

const f = (patch: Partial<AllProductsFilters>): AllProductsFilters => ({
  ...DEFAULT_ALL_PRODUCTS_FILTERS,
  ...patch,
})
const ids = (list: Product[]) => list.map((p) => p.id)

describe('filterAndSortProducts', () => {
  it('sorts by name by default', () => {
    expect(ids(filterAndSortProducts(products, f({}), ''))).toEqual([
      1, 3, 2, 4,
    ])
  })

  it('filters by category, status, menu and stock', () => {
    expect(
      ids(filterAndSortProducts(products, f({ categories: ['Kaffee'] }), '')),
    ).toEqual([2, 4])
    expect(
      ids(filterAndSortProducts(products, f({ status: 'paused' }), '')),
    ).toEqual([3])
    expect(
      ids(filterAndSortProducts(products, f({ menu: 'hidden' }), '')),
    ).toEqual([3])
    expect(
      ids(filterAndSortProducts(products, f({ stock: 'low' }), '')),
    ).toEqual([1])
    expect(
      ids(filterAndSortProducts(products, f({ stock: 'out' }), '')),
    ).toEqual([3])
  })

  it('combines flags with AND', () => {
    expect(
      ids(filterAndSortProducts(products, f({ flags: ['no_image'] }), '')),
    ).toEqual([3])
    expect(
      ids(
        filterAndSortProducts(
          products,
          f({ flags: ['with_options', 'no_image'] }),
          '',
        ),
      ),
    ).toEqual([])
  })

  it('searches option names and ignores case', () => {
    expect(ids(filterAndSortProducts(products, f({}), 'HAFER'))).toEqual([4])
  })

  it('sorts by effective price (cheapest split option)', () => {
    expect(effectivePrice(products[3]!)).toBe(150)
    expect(
      ids(filterAndSortProducts(products, f({ sort: 'price-asc' }), '')),
    ).toEqual([4, 2, 3, 1])
  })

  it('sorts newest first', () => {
    expect(
      ids(filterAndSortProducts(products, f({ sort: 'newest' }), ''))[0],
    ).toBe(3)
  })
})

describe('countByCategory / activeFilterCount', () => {
  it('counts per category ignoring the category filter itself', () => {
    expect(
      countByCategory(
        products,
        f({ categories: ['Kaffee'], status: 'active' }),
        '',
      ),
    ).toEqual({ Kuchen: 1, Kaffee: 2 })
  })

  it('counts active filters without sort', () => {
    expect(activeFilterCount(f({ sort: 'newest' }))).toBe(0)
    expect(
      activeFilterCount(
        f({ categories: ['A', 'B'], status: 'paused', flags: ['no_image'] }),
      ),
    ).toBe(4)
  })
})
