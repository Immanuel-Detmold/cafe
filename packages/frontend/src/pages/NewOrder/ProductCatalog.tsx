import { cn } from '@/lib/utils'
import { SearchX } from 'lucide-react'
import { type ComponentProps } from 'react'

import ProductsInCategory from './ProductsInCategory'
import { type GroupedProducts } from './orderCartLogic'

type ProductCatalogProps = Omit<
  ComponentProps<typeof ProductsInCategory>,
  'products'
> & {
  groupedProducts: GroupedProducts | undefined
  colorMap: Record<string, string>
}

/** Product grid grouped by category (heading with colour dot) + empty state */
const ProductCatalog = ({
  groupedProducts,
  colorMap,
  ...productsInCategoryProps
}: ProductCatalogProps) => (
  <div
    className={cn(
      'relative pb-4 pt-2',
      productsInCategoryProps.view === 'compact' ? 'space-y-4' : 'space-y-6',
    )}
  >
    {groupedProducts &&
      Object.entries(groupedProducts).map(([category, products]) => (
        <section key={category} aria-label={category}>
          <h2 className="mb-2 flex items-center gap-2 text-base font-semibold tracking-tight">
            <span
              aria-hidden
              className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/15"
              style={{ backgroundColor: colorMap[category] ?? '#f59e0b' }}
            />
            {category}
            <span className="text-muted-foreground text-sm font-normal tabular-nums">
              {products.length}
            </span>
          </h2>
          <ProductsInCategory
            products={products}
            {...productsInCategoryProps}
          />
        </section>
      ))}
    {groupedProducts && Object.keys(groupedProducts).length === 0 && (
      <div className="text-muted-foreground flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed py-12 text-center">
        <SearchX className="h-8 w-8 opacity-50" />
        <p>Keine Produkte in dieser Kategorie</p>
      </div>
    )}
  </div>
)

export default ProductCatalog
