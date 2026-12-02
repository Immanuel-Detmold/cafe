import { format } from 'date-fns'
import { de } from 'date-fns/locale'
import { CoffeeIcon } from 'lucide-react'
import { useEffect, useState } from 'react'

import cafeLogo from '@/components/ui/icons/svg_immanuel_cafe.svg'

/** Dark wood wall, very calm. CSS only. */
export const PickupAmbient = () => <div className="rfp-ambient" aria-hidden />

const useNow = (intervalMs: number) => {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

const countLabel = (count: number) =>
  count === 1 ? '1 Bestellung bereit' : `${count} Bestellungen bereit`

export const ScreenHeader = ({ count }: { count: number | undefined }) => {
  const now = useNow(10_000)
  return (
    <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-8 px-[3.3vw] pb-[1.6vh] pt-[2.8vh]">
      <div className="flex min-w-0 items-center gap-[1.1vw]">
        <img
          src={cafeLogo}
          alt=""
          className="aspect-square h-[6.6vh] shrink-0 rounded-full ring-2 ring-[rgba(185,136,80,0.55)]"
        />
        <p className="rfp-brand truncate text-[4.1vh] text-[#e8dcc3]">
          Immanuel Café
        </p>
      </div>

      <div className="text-center">
        <h1 className="pl-[0.22em] text-[4.2vh] font-normal uppercase leading-none tracking-[0.22em] text-[var(--rfp-cream)]">
          Abholbereit
        </h1>
        <p className="mt-[1vh] h-[2vh] text-[1.9vh] leading-none text-[var(--rfp-cream-dim)]">
          {count !== undefined && count > 0 ? countLabel(count) : ''}
        </p>
      </div>

      <div className="justify-self-end text-right">
        <p className="rfp-num text-[5vh] font-normal text-[#e0d3b9]">
          {format(now, 'HH:mm')}
        </p>
        <p className="mt-[0.6vh] text-[1.7vh] text-[var(--rfp-cream-dim)]">
          {format(now, 'EEEE, d. MMMM', { locale: de })}
        </p>
      </div>
    </header>
  )
}

/** Staff: the nav bar already says "Abholbereit", so only a small count line. */
export const StaffHeader = ({ count }: { count: number | undefined }) =>
  count !== undefined && count > 0 ? (
    <p className="text-muted-foreground text-sm">{countLabel(count)}</p>
  ) : null

export const StaffEmptyState = () => (
  <div className="text-muted-foreground flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-16 text-center">
    <CoffeeIcon className="h-10 w-10" strokeWidth={1.5} />
    <p className="text-foreground mt-3 text-lg font-medium">
      Gerade ist nichts abholbereit ☕
    </p>
    <p className="mt-1 text-sm">
      Neue fertige Bestellungen erscheinen hier automatisch.
    </p>
  </div>
)

/** Public display only. */
export const PickupEmptyState = () => (
  <div className="flex h-full flex-col items-center justify-center px-6 py-16 text-center">
    <CoffeeIcon
      className="h-[10vh] w-[10vh] text-[#c9a25e] opacity-80"
      strokeWidth={1.1}
    />
    <p className="mt-[3vh] text-[4.6vh] font-normal text-[var(--rfp-cream)]">
      Gerade ist nichts abholbereit
    </p>
    <p className="mt-[1.4vh] text-[2.3vh] text-[var(--rfp-cream-dim)]">
      Sobald deine Bestellung fertig ist, erscheint hier deine Nummer.
    </p>
  </div>
)

/** /screen: the number being called right now, huge and centred (~5 s). */
export const PickupCallOverlay = ({
  orderNumber,
  customerName,
}: {
  orderNumber: string
  customerName?: string | null
}) => (
  <div
    className="rfp-call fixed inset-0 z-50 flex flex-col items-center justify-center text-center"
    role="status"
    aria-live="assertive"
  >
    <div className="rfp-call-backdrop absolute inset-0" />
    <div className="rfp-call-halo absolute left-1/2 top-1/2 h-[90vh] w-[90vh] -translate-x-1/2 -translate-y-1/2" />
    <div className="rfp-call-body relative flex flex-col items-center">
      <p className="pl-[0.4em] text-[2.2vh] font-semibold uppercase tracking-[0.4em] text-[#c9a25e]">
        Aufruf
      </p>
      <p className="rfp-num rfp-chalk-num rfp-call-number mt-[1.5vh] text-[min(44vh,36vw)]">
        <span className="rfp-hash">#</span>
        {orderNumber}
      </p>
      {customerName && (
        <p className="mt-[1.5vh] text-[5vh] leading-tight tracking-[0.04em] text-[var(--rfp-cream-dim)]">
          {customerName}
        </p>
      )}
      <p className="mt-[2vh] text-[3.4vh] text-[var(--rfp-cream-dim)]">
        Bestellung {orderNumber} – bitte abholen
      </p>
    </div>
  </div>
)
