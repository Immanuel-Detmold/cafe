import { imgPlaceHolder } from '@/data/data'
import { type Product } from '@/data/useProducts'
import { centsToEuro } from '@/generalHelperFunctions/currencyHelperFunction'
import { Variation } from '@/lib/customTypes'
import { cn } from '@/lib/utils'
import { ChevronRightIcon, LayersIcon } from 'lucide-react'

// Compact row for the "Liste" view on /admin/all-products: small thumbnail,
// name, price, status. Same price rule as ProductCard ("ab" for split options).
const ProductListRow = ({
  product,
  onClick,
}: {
  product: Product
  onClick: () => void
}) => {
  const options = (product.options as Variation[] | null) ?? []
  const splitOptions = product.menu_split_options && options.length > 0
  const minOptionPrice = splitOptions
    ? Math.min(...options.map((o) => parseFloat(o.price)))
    : null
  const price =
    minOptionPrice !== null && !Number.isNaN(minOptionPrice)
      ? `ab ${centsToEuro(minOptionPrice)} €`
      : `${centsToEuro(product.price)} €`

  return (
    <button
      type="button"
      onClick={onClick}
      className="hover:bg-muted/60 flex w-full items-center gap-3 px-2 py-1.5 text-left"
    >
      <img
        src={product.images?.[0] ?? imgPlaceHolder}
        alt={product.name}
        loading="lazy"
        className={cn(
          'h-10 w-10 shrink-0 rounded object-cover',
          product.paused && 'opacity-40 grayscale',
        )}
      />

      <div className="min-w-0 flex-1">
        <div
          className={cn(
            'truncate text-sm font-semibold',
            product.paused && 'text-muted-foreground',
          )}
        >
          {product.name}
        </div>
        {(product.paused || splitOptions || product.stock !== null) && (
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
            {product.paused && (
              <span className="rounded bg-gray-800 px-1.5 font-semibold text-white">
                Pausiert
              </span>
            )}
            {splitOptions && (
              <span className="flex items-center gap-0.5">
                <LayersIcon className="h-3 w-3" />
                {options.length} {options.length === 1 ? 'Option' : 'Optionen'}
              </span>
            )}
            {product.stock !== null && <span>Bestand: {product.stock}</span>}
          </div>
        )}
      </div>

      <span className="shrink-0 text-sm tabular-nums">{price}</span>
      <ChevronRightIcon className="text-muted-foreground h-4 w-4 shrink-0" />
    </button>
  )
}

export default ProductListRow
