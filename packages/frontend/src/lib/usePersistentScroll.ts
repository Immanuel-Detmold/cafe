import {
  getScrollPosition,
  setScrollPosition,
} from '@/data/scrollPositionStore'
import { RefObject, useEffect } from 'react'

// Hält die Scroll-Position über einen Reload hinweg.
// - Ohne `ref`: scrollt das Fenster (öffentliche Seiten wie /menu).
// - Mit `ref`: scrollt dieses Element (Admin-Layout scrollt im Container in Navigation.tsx,
//   nicht im Fenster – das stellt der Browser beim Reload nicht selbst wieder her).
// Da Inhalte erst nach dem Laden (React Query) erscheinen, wird die Zielposition einige
// Sekunden lang immer wieder gesetzt, bis sie erreichbar und die Höhe stabil ist.
// Sobald der Nutzer selbst scrollt/tippt, wird abgebrochen.

const currentPath = () => window.location.pathname + window.location.search

// Nur bei Reload bzw. Zurück/Vor wiederherstellen, und nur für die URL, mit der das
// Dokument geladen wurde – nicht beim normalen Öffnen eines Links.
const initialPath = currentPath()
const isReloadLike = (() => {
  try {
    const nav = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined
    return nav?.type === 'reload' || nav?.type === 'back_forward'
  } catch {
    return false
  }
})()

const restoredScrollers = new Set<string>()

const RESTORE_TIMEOUT_MS = 8000
const STABLE_MS = 800
const SAVE_DELAY_MS = 150
const USER_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

export const usePersistentScroll = (
  scrollerId: string,
  ref?: RefObject<HTMLElement>,
) => {
  useEffect(() => {
    const el = ref
      ? ref.current
      : (document.scrollingElement as HTMLElement | null) ??
        document.documentElement
    if (!el) return
    const scrollTarget: HTMLElement | Window = ref ? el : window

    let restoring = false
    let rafId = 0
    let saveTimer: ReturnType<typeof setTimeout> | undefined

    const save = () =>
      setScrollPosition(scrollerId, currentPath(), el.scrollTop)

    const onScroll = () => {
      if (restoring) return
      clearTimeout(saveTimer)
      saveTimer = setTimeout(save, SAVE_DELAY_MS)
    }
    const onPageHide = () => {
      if (!restoring) save()
    }

    const removeUserListeners = () =>
      USER_EVENTS.forEach((e) =>
        window.removeEventListener(e, finishRestoring, true),
      )
    function finishRestoring() {
      if (!restoring) return
      restoring = false
      cancelAnimationFrame(rafId)
      removeUserListeners()
      restoredScrollers.add(scrollerId)
    }

    const target =
      isReloadLike &&
      !restoredScrollers.has(scrollerId) &&
      currentPath() === initialPath
        ? getScrollPosition(scrollerId, initialPath)
        : null

    if (target && target > 0) {
      restoring = true
      USER_EVENTS.forEach((e) =>
        window.addEventListener(e, finishRestoring, {
          capture: true,
          passive: true,
        }),
      )
      const start = performance.now()
      let lastHeight = -1
      let stableSince = start
      const tick = (now: number) => {
        if (!restoring) return
        const max = Math.max(0, el.scrollHeight - el.clientHeight)
        const want = Math.min(target, max)
        if (Math.abs(el.scrollTop - want) > 1) el.scrollTop = want
        if (el.scrollHeight !== lastHeight || want < target) {
          lastHeight = el.scrollHeight
          stableSince = now
        }
        if (now - start > RESTORE_TIMEOUT_MS || now - stableSince > STABLE_MS) {
          finishRestoring()
          return
        }
        rafId = requestAnimationFrame(tick)
      }
      rafId = requestAnimationFrame(tick)
    } else {
      restoredScrollers.add(scrollerId)
    }

    scrollTarget.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pagehide', onPageHide)
    return () => {
      // Abbrechen ohne als "wiederhergestellt" zu markieren (StrictMode-Doppel-Effekt).
      restoring = false
      cancelAnimationFrame(rafId)
      removeUserListeners()
      clearTimeout(saveTimer)
      scrollTarget.removeEventListener('scroll', onScroll)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [scrollerId, ref])
}
