import { useOnlineStatus } from '@/lib/useOnlineStatus'
import { WifiOff } from 'lucide-react'

export const OFFLINE_MENU_TEXT =
  'Keine Internetverbindung – die Karte ist evtl. nicht aktuell, Bestellen ist gerade nicht möglich'

/** Small floating hint at the bottom left; leaves room for the cart button. */
const MenuOfflineBanner = () => {
  const isOnline = useOnlineStatus()
  if (isOnline) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-card text-muted-foreground fixed bottom-6 left-4 right-24 z-40 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs shadow-md sm:right-auto sm:max-w-sm"
    >
      <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <span>{OFFLINE_MENU_TEXT}</span>
    </div>
  )
}

export default MenuOfflineBanner
