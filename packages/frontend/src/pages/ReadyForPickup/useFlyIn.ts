import { MutableRefObject, useCallback, useLayoutEffect, useRef } from 'react'

/** Last known rects of the "In Zubereitung" chips, by order id. */
export type ChipRects = MutableRefObject<Map<number, DOMRect>>

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * FLIP fly-in on /screen: a card that appears after the first load starts at
 * the rect its order last had in the "In Zubereitung" column and moves into
 * the grid (transform/opacity only, Web Animations API). Runs in a layout
 * effect, so the card is never painted at its final spot first. Without a
 * chip rect (column hidden, order created as ready) the card's CSS fade/scale
 * entrance plays instead; with reduced motion only the highlight remains.
 */
export const useFlyIn = (ids: number[] | undefined, chipRects: ChipRects) => {
  const cards = useRef(new Map<number, HTMLElement>())
  const seen = useRef<Set<number> | null>(null)
  const key = ids ? ids.join(',') : null

  const registerCard = useCallback(
    (id: number) => (el: HTMLElement | null) => {
      if (el) cards.current.set(id, el)
      else cards.current.delete(id)
    },
    [],
  )

  useLayoutEffect(() => {
    if (key === null) return
    const current = key === '' ? [] : key.split(',').map(Number)
    if (seen.current === null) {
      seen.current = new Set(current)
      return
    }
    const previous = seen.current
    seen.current = new Set(current)
    if (prefersReducedMotion()) return

    current
      .filter((id) => !previous.has(id))
      .forEach((id) => {
        const el = cards.current.get(id)
        const from = chipRects.current.get(id)
        if (!el || !from || from.width === 0 || !el.animate) return
        const to = el.getBoundingClientRect()
        if (to.width === 0) return
        // Fit the card into the chip, centred on it.
        const scale = Math.min(from.width / to.width, from.height / to.height)
        const dx = from.left + (from.width - to.width * scale) / 2 - to.left
        const dy = from.top + (from.height - to.height * scale) / 2 - to.top
        el.style.transformOrigin = '0 0'
        const animation = el.animate(
          [
            {
              transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
              opacity: 0.5,
            },
            { opacity: 1, offset: 0.4 },
            { transform: 'translate(0, 0) scale(1)', opacity: 1 },
          ],
          { duration: 1100, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
        )
        const reset = () => {
          el.style.transformOrigin = ''
        }
        animation.onfinish = reset
        animation.oncancel = reset
      })
  }, [key, chipRects])

  return registerCard
}
