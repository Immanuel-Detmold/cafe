import {
  type DeletedProduct,
  useDeletedProductsQuery,
  useRestoreProductMutation,
} from '@/data/useProducts'
import { centsToEuro } from '@/generalHelperFunctions/currencyHelperFunction'
import { formatDateToDateAndTime } from '@/generalHelperFunctions/dateHelperFunctions'
import {
  ChevronLeftIcon,
  Loader2Icon,
  RotateCcwIcon,
  Trash2Icon,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/use-toast'

// "Papierkorb": soft-deleted products (Products.deleted = true), with restore.
const DeletedProducts = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const {
    data: products,
    isLoading,
    error,
  } = useDeletedProductsQuery({
    searchTerm,
  })
  const navigate = useNavigate()

  return (
    <>
      {error && <div>{JSON.stringify(error)}</div>}

      <div className="header bg-background sticky top-0 z-50 flex items-center gap-2 pb-1 pt-2">
        <button
          type="button"
          onClick={() => navigate('/admin/all-products')}
          className="cursor-pointer hover:text-gray-500"
          aria-label="Zurück zu allen Produkten"
          title="Zurück zu allen Produkten"
        >
          <ChevronLeftIcon />
        </button>
        <h1 className="flex items-center gap-1 whitespace-nowrap text-xl font-bold">
          <Trash2Icon className="h-5 w-5" />
          Papierkorb
        </h1>
        <Input
          className="w-full"
          placeholder="Gelöschtes Produkt suchen"
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <p className="text-muted-foreground mt-1 text-sm">
        Gelöschte Produkte. Beim Löschen entfernte Bilder müssen nach dem
        Wiederherstellen neu hochgeladen werden.
      </p>

      {isLoading && <Loader2Icon className="mx-auto mt-6 animate-spin" />}

      {products && products.length === 0 && (
        <p className="text-muted-foreground mt-6 text-center">
          {searchTerm
            ? 'Keine gelöschten Produkte gefunden.'
            : 'Der Papierkorb ist leer.'}
        </p>
      )}

      {products && products.length > 0 && (
        <div className="mt-3 divide-y overflow-hidden rounded-md border">
          {products.map((product) => (
            <DeletedProductRow key={product.id} product={product} />
          ))}
        </div>
      )}
    </>
  )
}

const DeletedProductRow = ({ product }: { product: DeletedProduct }) => {
  const { mutate: restoreProduct, isPending } = useRestoreProductMutation()
  const { toast } = useToast()
  const navigate = useNavigate()

  const handleRestore = () => {
    restoreProduct(product, {
      onSuccess: ({ product: restored, missingImages }) => {
        toast({
          title: `${restored.name} wiederhergestellt! ✅`,
          description:
            missingImages > 0
              ? `${missingImages} Bild(er) fehlen und müssen neu hochgeladen werden.`
              : undefined,
          duration: 2000,
        })
        navigate('/admin/all-products/' + restored.id)
      },
      onError: (err) => {
        toast({ title: 'Produkt konnte nicht wiederhergestellt werden! ❌' })
        console.error('Failed to restore product:', err)
      },
    })
  }

  return (
    <div className="flex items-center gap-3 px-2 py-2">
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold">{product.name}</div>
        <div className="text-muted-foreground flex flex-wrap gap-x-2 text-xs">
          <span>{product.category}</span>
          <span>
            {product.deleted_at
              ? `Gelöscht ${formatDateToDateAndTime(product.deleted_at)}${
                  product.deleted_by ? ` von ${product.deleted_by}` : ''
                }`
              : 'Löschdatum unbekannt'}
          </span>
        </div>
      </div>

      <span className="shrink-0 text-sm tabular-nums">
        {centsToEuro(product.price)} €
      </span>

      <Button
        variant="outline"
        size="sm"
        className="shrink-0"
        disabled={isPending}
        onClick={handleRestore}
      >
        {isPending ? (
          <Loader2Icon className="h-4 w-4 animate-spin" />
        ) : (
          <RotateCcwIcon className="h-4 w-4 sm:mr-1" />
        )}
        <span className="hidden sm:inline">Wiederherstellen</span>
      </Button>
    </div>
  )
}

export default DeletedProducts
