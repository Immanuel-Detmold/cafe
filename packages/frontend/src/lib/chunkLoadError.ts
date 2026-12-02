// Nach einem Deploy existieren die alten Chunk-Dateien (Hash im Namen) nicht mehr.
// Ein noch offener Tab, der dann eine lazy Route nachlädt, bekommt einen 404 → wir
// laden die Seite einmal neu, damit index.html die neuen Chunk-Namen liefert.

const RELOAD_KEY = 'chunk-reload-at'
// Innerhalb dieses Fensters wird nicht erneut automatisch neu geladen (Schleifenschutz).
const RELOAD_GUARD_MS = 60_000

const CHUNK_ERROR_PATTERNS = [
  'Failed to fetch dynamically imported module', // Chrome / Edge
  'error loading dynamically imported module', // Firefox
  'Importing a module script failed', // Safari
  'Failed to load module script', // falscher MIME-Typ (z. B. HTML statt JS)
  'Unable to preload CSS', // Vite-Preload-Helper
]

export function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  if (error.name === 'ChunkLoadError') return true
  return CHUNK_ERROR_PATTERNS.some((p) => error.message.includes(p))
}

/**
 * Lädt die Seite einmal neu. Gibt `false` zurück (und lädt nicht neu), wenn
 * kürzlich schon neu geladen wurde oder sessionStorage nicht verfügbar ist –
 * ohne Speicher kein Schleifenschutz, also lieber die Fehlerseite zeigen.
 */
export function reloadOnceForChunkError(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0)
    if (Date.now() - last < RELOAD_GUARD_MS) return false
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    return false
  }
  window.location.reload()
  return true
}
