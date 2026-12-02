import { cn } from '@/lib/utils'
import { CheckIcon, ImageIcon, ImageOffIcon } from 'lucide-react'
import { useState } from 'react'

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

// An image the user can assign to a product option: either an already uploaded
// product image (url = public URL) or a file selected for upload but not yet
// saved (pending = true, url = the object URL that FileUpload uses as its key).
export type OptionImageChoice = {
  url: string
  pending: boolean
}

type OptionImagePickerProps = {
  value: string | null | undefined
  choices: OptionImageChoice[]
  onChange: (url: string | null) => void
}

const OptionImagePicker = ({
  value,
  choices,
  onChange,
}: OptionImagePickerProps) => {
  const [open, setOpen] = useState(false)
  // An image that was deleted in the meantime counts as "no image"
  const selected = choices.find((c) => c.url === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title="Bild zuordnen"
          className="border-input bg-background hover:bg-accent flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border"
        >
          {selected ? (
            <img
              src={selected.url}
              alt="Optionsbild"
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon className="text-muted-foreground h-4 w-4" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start">
        <p className="mb-2 text-sm font-semibold">Bild für diese Option</p>
        {choices.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Lade unten zuerst Bilder hoch, dann kannst du sie hier zuordnen.
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              title="Kein Bild"
              onClick={() => {
                onChange(null)
                setOpen(false)
              }}
              className={cn(
                'flex aspect-square items-center justify-center rounded-md border',
                !selected && 'ring-primary ring-2',
              )}
            >
              <ImageOffIcon className="text-muted-foreground h-4 w-4" />
            </button>
            {choices.map((choice) => (
              <button
                key={choice.url}
                type="button"
                onClick={() => {
                  onChange(choice.url)
                  setOpen(false)
                }}
                className={cn(
                  'relative aspect-square overflow-hidden rounded-md border',
                  selected?.url === choice.url && 'ring-primary ring-2',
                )}
              >
                <img
                  src={choice.url}
                  alt="Produktbild"
                  className="h-full w-full object-cover"
                />
                {selected?.url === choice.url && (
                  <CheckIcon className="bg-primary text-primary-foreground absolute right-0.5 top-0.5 h-4 w-4 rounded-full p-0.5" />
                )}
                {choice.pending && (
                  <span className="bg-secondary absolute bottom-0 left-0 right-0 text-center text-[10px]">
                    neu
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

export default OptionImagePicker
