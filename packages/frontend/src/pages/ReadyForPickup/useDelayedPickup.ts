import { useEffect, useRef, useState } from 'react'

/** How long "Rückgängig" stays possible before a pickup is written. */
export const PICKUP_UNDO_MS = 5000

/** Order statuses after which "Abgeholt" must not run again. */
export const FINAL_ORDER_STATUSES: readonly string[] = ['finished']

export type CommitHandlers<T> = {
  /** Runs at most once per id (until `release`), after the delay or on flush. */
  commit: (id: number, payload: T) => void
  /**
   * Optional last check right before `commit` (timer and unmount only, see
   * `flushAll`). Resolving false skips `commit` and calls `onSkip`; a rejection
   * counts as true, so a failed check never blocks a commit.
   */
  shouldCommit?: (id: number) => Promise<boolean>
  /** The id left the pending state for good (undo is no longer possible). */
  onStart?: (id: number) => void
  /** `shouldCommit` said no: the id stays committed (hidden), nothing written. */
  onSkip?: (id: number, payload: T) => void
  /** Called whenever the set of hidden ids changes. */
  onChange?: () => void
}

type CommitterOptions<T> = CommitHandlers<T> & { delayMs?: number }

export type DelayedCommitter<T> = ReturnType<typeof createDelayedCommitter<T>>

/**
 * Delayed commit with undo, one independent timer per id. Framework-free so it
 * can be tested with fake timers. A committed id stays hidden until the data no
 * longer contains it (`forgetMissing`) or the write failed (`release`).
 */
export const createDelayedCommitter = <T>({
  delayMs = PICKUP_UNDO_MS,
  commit,
  shouldCommit,
  onStart,
  onSkip,
  onChange,
}: CommitterOptions<T>) => {
  const pending = new Map<
    number,
    { payload: T; timer: ReturnType<typeof setTimeout> }
  >()
  const committed = new Set<number>()

  const run = (id: number, check: boolean) => {
    const entry = pending.get(id)
    if (!entry || committed.has(id)) return
    clearTimeout(entry.timer)
    pending.delete(id)
    committed.add(id)
    onChange?.()
    onStart?.(id)
    if (!check || !shouldCommit) {
      commit(id, entry.payload)
      return
    }
    void Promise.resolve()
      .then(() => shouldCommit(id))
      .catch(() => true)
      .then((ok) =>
        ok ? commit(id, entry.payload) : onSkip?.(id, entry.payload),
      )
  }

  return {
    /** Returns false if the id is already pending or committed. */
    schedule(id: number, payload: T) {
      if (pending.has(id) || committed.has(id)) return false
      pending.set(id, {
        payload,
        timer: setTimeout(() => run(id, true), delayMs),
      })
      onChange?.()
      return true
    },
    /** Cancels a pending commit. Returns false if it is too late. */
    undo(id: number) {
      const entry = pending.get(id)
      if (!entry) return false
      clearTimeout(entry.timer)
      pending.delete(id)
      onChange?.()
      return true
    },
    /**
     * Commits every pending id now. `check: false` skips `shouldCommit` for
     * the page hidden/closed case, where an extra round trip could be cut off
     * and lose the pickup.
     */
    flushAll({ check = true }: { check?: boolean } = {}) {
      for (const id of [...pending.keys()]) run(id, check)
    },
    /** The write failed: show the id again and allow a new attempt. */
    release(id: number) {
      if (committed.delete(id)) onChange?.()
    },
    /** Drops committed ids that are gone from the data, so they can reappear. */
    forgetMissing(presentIds: Iterable<number>) {
      const present = new Set(presentIds)
      let changed = false
      for (const id of committed) {
        if (!present.has(id)) changed = committed.delete(id) || changed
      }
      if (changed) onChange?.()
    },
    isPending: (id: number) => pending.has(id),
    isHidden: (id: number) => pending.has(id) || committed.has(id),
  }
}

/**
 * Double-booking guard for `shouldCommit`: false if the order is already in a
 * final status (or gone), true if it still needs the handler. A failed read
 * resolves true, so a network glitch never blocks a pickup.
 */
export const createNotYetFinishedCheck =
  (readStatus: (id: number) => Promise<string | null>) =>
  async (id: number) => {
    try {
      const status = await readStatus(id)
      return status !== null && !FINAL_ORDER_STATUSES.includes(status)
    } catch {
      return true
    }
  }

type Listenable = {
  addEventListener(type: string, listener: () => void): void
  removeEventListener(type: string, listener: () => void): void
}

/**
 * Commits all pending ids when the page is hidden or closed (without the
 * status check, see `flushAll`), and when the returned cleanup runs
 * (component unmount, with the check). Never loses a pickup.
 */
export const bindPageLifecycle = (
  committer: Pick<DelayedCommitter<unknown>, 'flushAll'>,
  win: Listenable,
  doc: Listenable & { visibilityState: DocumentVisibilityState },
) => {
  const flushNow = () => committer.flushAll({ check: false })
  const onVisibility = () => {
    if (doc.visibilityState === 'hidden') flushNow()
  }
  win.addEventListener('pagehide', flushNow)
  doc.addEventListener('visibilitychange', onVisibility)
  return () => {
    win.removeEventListener('pagehide', flushNow)
    doc.removeEventListener('visibilitychange', onVisibility)
    committer.flushAll()
  }
}

/** React wrapper: re-renders on changes and always calls the latest handlers. */
export const useDelayedPickup = <T>(
  handlers: Omit<CommitHandlers<T>, 'onChange'>,
  delayMs = PICKUP_UNDO_MS,
) => {
  const ref = useRef(handlers)
  ref.current = handlers
  const [, setVersion] = useState(0)
  const [committer] = useState(() =>
    createDelayedCommitter<T>({
      delayMs,
      commit: (id, payload) => ref.current.commit(id, payload),
      shouldCommit: (id) =>
        ref.current.shouldCommit?.(id) ?? Promise.resolve(true),
      onStart: (id) => ref.current.onStart?.(id),
      onSkip: (id, payload) => ref.current.onSkip?.(id, payload),
      onChange: () => setVersion((v) => v + 1),
    }),
  )

  useEffect(() => bindPageLifecycle(committer, window, document), [committer])

  return committer
}
