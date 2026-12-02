import { hexToRgba } from '@/generalHelperFunctions/colorHelperFunctions'
import { ShoppingCart } from 'lucide-react'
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

/** Product grid grouped by category (colored blocks) + empty state */
const ProductCatalog = ({
  groupedProducts,
  colorMap,
  ...productsInCategoryProps
}: ProductCatalogProps) => (
  <div className="relative">
    {groupedProducts &&
      Object.entries(groupedProducts).map(([category, products]) => (
        <div
          key={category}
          className="mt-4 rounded-lg border-l-4 p-3"
          style={{
            borderColor: colorMap[category],
            backgroundColor: colorMap[category]
              ? hexToRgba(colorMap[category], 0.12)
              : undefined,
          }}
        >
          <h2
            className="w-full font-bold"
            style={{ color: colorMap[category] }}
          >
            {category}
          </h2>
          {/* Iterate over each product in the current category */}
          <ProductsInCategory
            products={products}
            {...productsInCategoryProps}
          />
        </div>
      ))}
    {groupedProducts && Object.keys(groupedProducts).length === 0 && (
      <div className="text-muted-foreground mt-8 flex flex-col items-center justify-center gap-2 py-8 text-center">
        <ShoppingCart className="h-8 w-8 opacity-50" />
        <p>Keine Produkte in dieser Kategorie</p>
      </div>
    )}
  </div>
)

export default ProductCatalog
