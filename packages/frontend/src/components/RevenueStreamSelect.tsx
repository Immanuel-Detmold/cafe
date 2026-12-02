import {
  RevenueStreamSelection,
  useRevenueStreamsQuery,
} from '@/data/useRevenueStreams.tsx'
import { Label } from '@radix-ui/react-label'
import { Layers3 } from 'lucide-react'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// "Umsatzgruppe" filter used by the Statistik and Ausgaben pages.
// Pair with useSelectedRevenueStream() for the shared, persisted state.
export const RevenueStreamSelect = ({
  value,
  onChange,
  id = 'revenue-stream-select',
}: {
  value: RevenueStreamSelection
  onChange: (next: RevenueStreamSelection) => void
  id?: string
}) => {
  const { data: revenueStreams } = useRevenueStreamsQuery()

  return (
    <div className="flex flex-col space-y-1.5">
      <Label htmlFor={id} className="font-black">
        Umsatzgruppe
      </Label>
      <Select
        value={value.toString()}
        onValueChange={(next) => {
          onChange(next === 'all' ? 'all' : parseInt(next))
        }}
      >
        <SelectTrigger id={id} className="mr-auto w-[200px]">
          <SelectValue placeholder="Umsatzgruppe wählen" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            <div className="flex items-center gap-2">
              <Layers3 className="h-4 w-4" />
              Alle Gruppen
            </div>
          </SelectItem>
          {revenueStreams?.map((stream) => (
            <SelectItem key={stream.id} value={stream.id.toString()}>
              {stream.icon} {stream.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

// Icon of the selected stream (Layers3 for "Alle Gruppen"), shown on KPI cards.
export const RevenueStreamIcon = ({
  value,
}: {
  value: RevenueStreamSelection
}) => {
  const { data: revenueStreams } = useRevenueStreamsQuery()
  if (value === 'all') return <Layers3 className="h-4 w-4" />
  return <>{revenueStreams?.find((s) => s.id === value)?.icon}</>
}
