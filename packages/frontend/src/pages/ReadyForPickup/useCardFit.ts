import { RefObject, useLayoutEffect, useState } from 'react'

import { fitCards } from './pickupLayout'

type Area = { width: number; height: number; vw: number; vh: number }

/**
 * Measures the /screen card area (ResizeObserver, no polling) and returns the
 * shared card size for `count` cards. Base size ≈ 21 % of the viewport width
 * (≈ 400 px on a 1920 px screen), capped by the height on wide screens.
 */
export const useCardFit = (
  ref: RefObject<HTMLElement>,
  count: number,
  enabled: boolean,
) => {
  const [area, setArea] = useState<Area | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!enabled || !el) return
    const measure = () =>
      setArea({
        width: el.clientWidth,
        height: el.clientHeight,
        vw: window.innerWidth,
        vh: window.innerHeight,
      })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, enabled])

  const vw = area?.vw ?? 1920
  const vh = area?.vh ?? 1080
  const gap = Math.round(Math.max(12, vw * 0.012))
  const fit = fitCards({
    count,
    width: area?.width ?? vw * 0.7,
    height: area?.height ?? vh * 0.8,
    baseWidth: Math.min(vw * 0.21, vh * 0.4),
    gap,
  })
  return { ...fit, gap }
}
