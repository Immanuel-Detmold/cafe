import { Variation } from '@/lib/customTypes'
import { Label } from '@radix-ui/react-label'
import { Trash2 } from 'lucide-react'
import { ComponentPropsWithoutRef, ReactNode, forwardRef } from 'react'

import InfoIconPopover from '@/components/InfoIconPopover'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

import OptionImagePicker, { OptionImageChoice } from './OptionImagePicker'

interface ProductVariationsProps {
  options: Variation[]
  extras: Variation[]
  onUpdateOptions: (newOptions: Variation[]) => void
  onUpdateExtras: (newExtras: Variation[]) => void
  splitOnMenu: boolean
  onSplitOnMenuChange: (value: boolean) => void
  imageChoices: OptionImageChoice[]
}

const DeleteButton = forwardRef<
  HTMLButtonElement,
  ComponentPropsWithoutRef<typeof Button>
>((props, ref) => (
  <Button
    ref={ref}
    variant="ghost"
    size="icon"
    title="Entfernen"
    className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive shrink-0"
    {...props}
  >
    <Trash2 className="h-4 w-4" />
  </Button>
))
DeleteButton.displayName = 'DeleteButton'

// One option/extra row: [optional image] [name] [price €] [delete]
const VariationRow = ({
  item,
  itemLabel,
  namePlaceholder,
  onChange,
  onDelete,
  leading,
}: {
  item: Variation
  itemLabel: 'Option' | 'Extra'
  namePlaceholder: string
  onChange: (field: 'name' | 'price', value: string) => void
  onDelete: () => void
  leading?: ReactNode
}) => (
  <div className="flex items-center gap-2">
    {leading}
    <Input
      placeholder={namePlaceholder}
      value={item.name}
      onChange={(e) => onChange('name', e.target.value)}
      className="min-w-0 flex-1"
    />
    <div className="relative w-24 shrink-0">
      <Input
        type="text"
        inputMode="numeric"
        placeholder="0,00"
        value={item.price}
        onChange={(e) => onChange('price', e.target.value)}
        className="pr-7 text-right"
      />
      <span className="text-muted-foreground pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm">
        €
      </span>
    </div>
    {item.name.trim() === '' && item.price.trim() === '' ? (
      // Empty, freshly added row: nothing to lose, remove right away
      <DeleteButton onClick={onDelete} />
    ) : (
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <DeleteButton />
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {itemLabel} „{item.name.trim() || 'ohne Namen'}“ entfernen?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Die Änderung wird erst beim Speichern des Produkts übernommen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={onDelete}
            >
              Entfernen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )}
  </div>
)

export function ProductVariations({
  options,
  extras,
  onUpdateOptions,
  onUpdateExtras,
  splitOnMenu,
  onSplitOnMenuChange,
  imageChoices,
}: ProductVariationsProps) {
  const handlePriceChange = (inputValue: string) => {
    inputValue = inputValue.replace(/\D/g, '')
    const p = inputValue.replace(',', '')
    const l = p.substring(0, p.length - 2)
    const r = p.substring(p.length - 2, p.length)
    inputValue = l + ',' + r
    if (inputValue === ',') inputValue = ''
    return inputValue
  }

  const addVariation = (type: 'option' | 'extra') => {
    const newVariation = { id: Date.now().toString(), name: '', price: '' }
    if (type === 'option') {
      onUpdateOptions([...options, newVariation])
    } else {
      onUpdateExtras([...extras, newVariation])
    }
  }

  const updateVariation = (
    type: 'option' | 'extra',
    id: string,
    field: 'name' | 'price',
    value: string,
  ) => {
    const updateFn = (items: Variation[]) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: field === 'price' ? handlePriceChange(value) : value,
            }
          : item,
      )

    if (type === 'option') {
      onUpdateOptions(updateFn(options))
    } else {
      onUpdateExtras(updateFn(extras))
    }
  }

  const deleteVariation = (type: 'option' | 'extra', id: string) => {
    const filterFn = (items: Variation[]) =>
      items.filter((item) => item.id !== id)

    if (type === 'option') {
      onUpdateOptions(filterFn(options))
    } else {
      onUpdateExtras(filterFn(extras))
    }
  }

  return (
    <div className="mt-4 space-y-6">
      <div>
        <div className="mb-4 flex items-center ">
          <Label className="font-bold">Produktoptionen</Label>
          <InfoIconPopover text="Wenn bei einer Bestellung eine Produktoption ausgewählt wird, ersetzt der Preis der Option den normalen Produktpreis." />
        </div>
        <div className="mb-4 flex items-center">
          <Switch
            id="menu-split-options"
            checked={splitOnMenu}
            onCheckedChange={onSplitOnMenuChange}
          />
          <label htmlFor="menu-split-options" className="ml-2">
            Optionen einzeln auf Menükarte anzeigen
          </label>
          <InfoIconPopover text="Jede Produktoption erscheint auf der Menükarte als eigener Eintrag mit eigenem Preis. Über das Bild-Symbol neben einer Option kannst du ihr eines der Produktbilder zuordnen. Ohne zugeordnetes Bild wird das erste Produktbild verwendet." />
        </div>
        <div className="space-y-2">
          {options.map((option) => (
            <VariationRow
              key={option.id}
              item={option}
              itemLabel="Option"
              namePlaceholder="Optionsname"
              onChange={(field, value) =>
                updateVariation('option', option.id, field, value)
              }
              onDelete={() => deleteVariation('option', option.id)}
              leading={
                splitOnMenu && (
                  <OptionImagePicker
                    value={option.image}
                    choices={imageChoices}
                    onChange={(url) =>
                      onUpdateOptions(
                        options.map((item) =>
                          item.id === option.id
                            ? { ...item, image: url }
                            : item,
                        ),
                      )
                    }
                  />
                )
              }
            />
          ))}
        </div>
        <Button
          onClick={() => addVariation('option')}
          className="mt-2"
          size="sm"
          variant={'link'}
        >
          + Option hinzufügen
        </Button>
      </div>

      <div>
        <div className="mb-4 flex items-center">
          <Label className="font-bold">Extras</Label>
          <InfoIconPopover text="Produktextras: Zucker, Sahne, ..." />
        </div>

        <div className="space-y-2">
          {extras.map((extra) => (
            <VariationRow
              key={extra.id}
              item={extra}
              itemLabel="Extra"
              namePlaceholder="Extraname"
              onChange={(field, value) =>
                updateVariation('extra', extra.id, field, value)
              }
              onDelete={() => deleteVariation('extra', extra.id)}
            />
          ))}
        </div>
        <Button
          onClick={() => addVariation('extra')}
          className="mt-2"
          size="sm"
          variant={'link'}
        >
          + Extra hinzufügen
        </Button>
      </div>
    </div>
  )
}
