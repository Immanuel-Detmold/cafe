import { isChunkLoadError, reloadOnceForChunkError } from '@/lib/chunkLoadError'
import { cn } from '@/lib/utils'
import { AlertTriangle, RotateCw, SearchX } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  Link,
  isRouteErrorResponse,
  useLocation,
  useRouteError,
} from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { RouteFallback } from './RouteFallback'

function backLink(pathname: string): { to: string; label: string } {
  if (pathname.startsWith('/menu')) {
    return { to: '/menu', label: 'Zur Speisekarte' }
  }
  if (pathname.startsWith('/admin')) {
    return { to: '/admin/new-order', label: 'Zur Startseite' }
  }
  return { to: '/', label: 'Zur Startseite' }
}

function errorDetails(error: unknown): string {
  if (isRouteErrorResponse(error)) {
    return `${error.status} ${error.statusText}`.trim()
  }
  if (error instanceof Error) return error.message
  return String(error)
}

/**
 * `errorElement` für den Router. `inline` = innerhalb des Admin-Layouts
 * (Navigation bleibt sichtbar), sonst als ganze Seite.
 */
export function ErrorPage({ inline = false }: { inline?: boolean }) {
  const error = useRouteError()
  const { pathname } = useLocation()
  const chunkError = isChunkLoadError(error)
  // Bei Chunk-Fehlern (alter Deploy) erst einmal still neu laden.
  const [reloading, setReloading] = useState(chunkError)

  useEffect(() => {
    console.error(error)
    if (chunkError && !reloadOnceForChunkError()) setReloading(false)
  }, [error, chunkError])

  if (reloading) return <RouteFallback />

  const notFound = isRouteErrorResponse(error) && error.status === 404
  const back = backLink(pathname)
  const Icon = notFound ? SearchX : AlertTriangle

  return (
    <div
      className={cn(
        'bg-background text-foreground flex w-full items-center justify-center px-4 py-10',
        inline ? 'min-h-[60vh]' : 'min-h-screen',
      )}
    >
      <div className="bg-card text-card-foreground w-full max-w-md rounded-lg border p-6 text-center shadow-sm">
        <div className="bg-muted mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full">
          <Icon className="text-muted-foreground h-6 w-6" />
        </div>
        <h1 className="text-xl font-semibold">
          {notFound ? 'Seite nicht gefunden' : 'Da ist etwas schiefgelaufen'}
        </h1>
        <p className="text-muted-foreground mt-2 text-sm">
          {notFound
            ? 'Diese Seite gibt es nicht (mehr).'
            : chunkError
              ? 'Die App wurde aktualisiert. Bitte lade die Seite neu.'
              : 'Bitte lade die Seite neu. Wenn der Fehler bleibt, versuche es später noch einmal.'}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          {!notFound && (
            <Button onClick={() => window.location.reload()}>
              <RotateCw className="mr-2 h-4 w-4" />
              Neu laden
            </Button>
          )}
          <Button variant={notFound ? 'default' : 'outline'} asChild>
            <Link to={back.to}>{back.label}</Link>
          </Button>
        </div>
        {!notFound && (
          <details className="text-muted-foreground mt-6 text-left text-xs">
            <summary className="cursor-pointer select-none">
              Technische Details
            </summary>
            <pre className="bg-muted mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded p-2">
              {errorDetails(error)}
            </pre>
          </details>
        )}
      </div>
    </div>
  )
}
