import { useEffect, useRef, useState } from 'react'

/**
 * Ids that appeared since the first data load, kept "fresh" for `durationMs`.
 * Orders already on the board when the page opens are not fresh, so a reload
 * doesn't make everything glow. Purely presentational.
 */
export const useFreshIds = (ids: number[] | undefined, durationMs = 8000) => {
  const seen = useRef<Set<number> | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const [fresh, setFresh] = useState<ReadonlySet<number>>(new Set())
  const key = ids ? ids.join(',') : null

  useEffect(() => {
    if (key === null) return
    const current = key === '' ? [] : key.split(',').map(Number)
    if (seen.current === null) {
      seen.current = new Set(current)
      return
    }
    const previous = seen.current
    const added = current.filter((id) => !previous.has(id))
    seen.current = new Set(current)
    if (added.length === 0) return

    setFresh((prev) => new Set([...prev, ...added]))
    timers.current.push(
      setTimeout(() => {
        setFresh((prev) => {
          const next = new Set(prev)
          added.forEach((id) => next.delete(id))
          return next
        })
      }, durationMs),
    )
  }, [key, durationMs])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  return fresh
}
