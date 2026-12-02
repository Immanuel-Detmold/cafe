import { imgPlaceHolder } from '@/data/data'
import { type Product } from '@/data/useProducts'
import { centsToEuro } from '@/generalHelperFunctions/currencyHelperFunction'
import { Variation } from '@/lib/customTypes'
import { cn } from '@/lib/utils'
import { Label } from '@radix-ui/react-label'
import { LayersIcon } from 'lucide-react'

import { Card } from '@/components/ui/card'

import { AspectRatio } from './ui/aspect-ratio'

// Up to 4 tiles: 1 = full, 2 = halves, 3 = one big + two small, 4 = 2x2 grid.
// With more images than tiles, the last tile shows "+N".
const OptionCollage = ({
  images,
  name,
}: {
  images: string[]
  name: string
}) => {
  const tiles = images.slice(0, 4)
  const hidden = images.length - tiles.length

  return (
    <div
      className={cn(
        'grid h-full w-full gap-0.5 overflow-hidden rounded-md',
        tiles.length >= 2 && 'grid-cols-2',
        tiles.length >= 3 && 'grid-rows-2',
      )}
    >
      {tiles.map((url, index) => (
        <div
          key={url}
          className={cn(
            'relative overflow-hidden',
            tiles.length === 3 && index === 0 && 'row-span-2',
          )}
        >
          <img src={url} alt={name} className="h-full w-full object-cover" />
          {hidden > 0 && index === tiles.length - 1 && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-bold text-white md:text-lg">
              +{hidden}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

const Product = ({ product }: { product: Product }) => {
  const productImages = product.images ?? []
  const options = (product.options as Variation[] | null) ?? []
  const splitOptions = product.menu_split_options && options.length > 0

  // Split products: one tile per option image (in option order), falling back
  // to the product images when no option has its own image yet.
  const optionImages = splitOptions
    ? [
        ...new Set(
          options
            .map((o) => o.image)
            .filter((img): img is string => !!img)
            .filter((img) => productImages.includes(img)),
        ),
      ]
    : []
  const collageImages = optionImages.length > 0 ? optionImages : productImages

  const minOptionPrice = splitOptions
    ? Math.min(...options.map((o) => parseFloat(o.price)))
    : null

  return (
    <div className="relative h-full">
      <Card className="h-full overflow-clip p-1">
        {/* Under Picture */}
        <div className="relative flex h-full flex-col p-1 sm:p-2">
          <div className="relative inline-block">
            <AspectRatio ratio={1 / 1}>
              {splitOptions && collageImages.length > 1 ? (
                <OptionCollage images={collageImages} name={product.name} />
              ) : (
                <img
                  src={collageImages[0] ?? imgPlaceHolder}
                  alt={product.name}
                  className="mx-auto aspect-square rounded-md object-cover"
                />
              )}
            </AspectRatio>
            {splitOptions && (
              <div
                title="Optionen werden einzeln auf der Menükarte angezeigt"
                className="bg-background/90 absolute left-1 top-1 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold shadow"
              >
                <LayersIcon className="h-3 w-3" />
                {options.length} {options.length === 1 ? 'Option' : 'Optionen'}
              </div>
            )}
            {product.paused && (
              <div className="absolute -right-9 top-14 w-32 origin-top-right rotate-45 transform bg-gray-800 bg-opacity-75 px-2 py-1 text-center text-lg font-bold text-white">
                Pausiert
              </div>
            )}
          </div>
          <Label className="mt-2 cursor-pointer text-sm font-bold md:text-lg">
            {product.name}
          </Label>

          <Label className="m-0 mt-2 cursor-pointer text-xs text-gray-700 md:text-lg">
            {minOptionPrice !== null && !Number.isNaN(minOptionPrice)
              ? `ab ${centsToEuro(minOptionPrice)} €`
              : `Preis: ${centsToEuro(product.price)} €`}
          </Label>
        </div>
      </Card>
    </div>
  )
}

export default Product
