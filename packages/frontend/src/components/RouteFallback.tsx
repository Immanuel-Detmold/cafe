import { Loader2 } from 'lucide-react'

/** Schlichter Lade-Spinner, während ein Seiten-Chunk oder ein Loader lädt. */
export function RouteFallback() {
  return (
    <div
      className="bg-background text-muted-foreground flex min-h-screen w-full items-center justify-center"
      role="status"
      aria-label="Wird geladen"
    >
      <Loader2 className="h-6 w-6 animate-spin" />
    </div>
  )
}
