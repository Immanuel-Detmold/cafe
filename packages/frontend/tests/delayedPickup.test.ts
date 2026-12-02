import {
  PICKUP_UNDO_MS,
  bindPageLifecycle,
  createDelayedCommitter,
  createNotYetFinishedCheck,
} from '@/pages/ReadyForPickup/useDelayedPickup'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const setup = () => {
  const commit = vi.fn()
  const onChange = vi.fn()
  const committer = createDelayedCommitter<string>({ commit, onChange })
  return { commit, onChange, committer }
}

const fakePage = () => {
  const win = new EventTarget()
  const doc = Object.assign(new EventTarget(), {
    visibilityState: 'visible' as DocumentVisibilityState,
  })
  return { win, doc }
}

describe('createDelayedCommitter', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('commits after the delay, not before', () => {
    const { commit, committer } = setup()
    committer.schedule(1, 'order-1')
    expect(committer.isHidden(1)).toBe(true)

    vi.advanceTimersByTime(PICKUP_UNDO_MS - 1)
    expect(commit).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(commit.mock.calls).toEqual([[1, 'order-1']])
    expect(committer.isPending(1)).toBe(false)
    expect(committer.isHidden(1)).toBe(true)
  })

  it('undo cancels the commit and shows the order again', () => {
    const { commit, committer } = setup()
    committer.schedule(1, 'order-1')
    expect(committer.undo(1)).toBe(true)
    expect(committer.isHidden(1)).toBe(false)

    vi.advanceTimersByTime(PICKUP_UNDO_MS * 2)
    expect(commit).not.toHaveBeenCalled()
  })

  it('undo after the commit is too late', () => {
    const { committer } = setup()
    committer.schedule(1, 'order-1')
    vi.advanceTimersByTime(PICKUP_UNDO_MS)
    expect(committer.undo(1)).toBe(false)
  })

  it('handles several pending orders independently', () => {
    const { commit, committer } = setup()
    committer.schedule(1, 'order-1')
    vi.advanceTimersByTime(2000)
    committer.schedule(2, 'order-2')
    committer.schedule(3, 'order-3')
    committer.undo(2)

    vi.advanceTimersByTime(PICKUP_UNDO_MS - 2000)
    expect(commit.mock.calls).toEqual([[1, 'order-1']])

    vi.advanceTimersByTime(2000)
    expect(commit.mock.calls).toEqual([
      [1, 'order-1'],
      [3, 'order-3'],
    ])
  })

  it('never commits twice (double tap, flush, then timer)', () => {
    const { commit, committer } = setup()
    expect(committer.schedule(1, 'order-1')).toBe(true)
    expect(committer.schedule(1, 'order-1')).toBe(false)

    committer.flushAll()
    committer.flushAll()
    vi.advanceTimersByTime(PICKUP_UNDO_MS * 2)
    expect(committer.schedule(1, 'order-1')).toBe(false)
    expect(commit).toHaveBeenCalledTimes(1)
  })

  it('release after a failed write shows the order and allows a retry', () => {
    const { commit, committer } = setup()
    committer.schedule(1, 'order-1')
    vi.advanceTimersByTime(PICKUP_UNDO_MS)

    committer.release(1)
    expect(committer.isHidden(1)).toBe(false)
    expect(committer.schedule(1, 'order-1')).toBe(true)
    vi.advanceTimersByTime(PICKUP_UNDO_MS)
    expect(commit).toHaveBeenCalledTimes(2)
  })

  it('forgetMissing drops committed ids that left the data', () => {
    const { committer } = setup()
    committer.schedule(1, 'order-1')
    committer.schedule(2, 'order-2')
    vi.advanceTimersByTime(PICKUP_UNDO_MS)

    committer.forgetMissing([1])
    expect(committer.isHidden(1)).toBe(true)
    expect(committer.isHidden(2)).toBe(false)
  })

  it('notifies on every visible change', () => {
    const { onChange, committer } = setup()
    committer.schedule(1, 'order-1')
    committer.undo(1)
    expect(onChange).toHaveBeenCalledTimes(2)
  })
})

describe('bindPageLifecycle', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('unmount (cleanup) commits pending orders immediately', () => {
    const { commit, committer } = setup()
    const { win, doc } = fakePage()
    const cleanup = bindPageLifecycle(committer, win, doc)
    committer.schedule(1, 'order-1')
    committer.schedule(2, 'order-2')

    cleanup()
    expect(commit).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(PICKUP_UNDO_MS)
    expect(commit).toHaveBeenCalledTimes(2)
  })

  it('pagehide commits pending orders immediately', () => {
    const { commit, committer } = setup()
    const { win, doc } = fakePage()
    bindPageLifecycle(committer, win, doc)
    committer.schedule(1, 'order-1')

    win.dispatchEvent(new Event('pagehide'))
    expect(commit.mock.calls).toEqual([[1, 'order-1']])
  })

  it('commits when the page becomes hidden, not when it becomes visible', () => {
    const { commit, committer } = setup()
    const { win, doc } = fakePage()
    bindPageLifecycle(committer, win, doc)
    committer.schedule(1, 'order-1')

    doc.dispatchEvent(new Event('visibilitychange'))
    expect(commit).not.toHaveBeenCalled()

    doc.visibilityState = 'hidden'
    doc.dispatchEvent(new Event('visibilitychange'))
    expect(commit).toHaveBeenCalledTimes(1)
  })

  it('removes its listeners on cleanup', () => {
    const { commit, committer } = setup()
    const { win, doc } = fakePage()
    bindPageLifecycle(committer, win, doc)()
    committer.schedule(1, 'order-1')

    win.dispatchEvent(new Event('pagehide'))
    expect(commit).not.toHaveBeenCalled()
  })
})

describe('double-booking guard', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const setupGuarded = (readStatus: (id: number) => Promise<string | null>) => {
    const commit = vi.fn()
    const onSkip = vi.fn()
    const onStart = vi.fn()
    const readSpy = vi.fn(readStatus)
    const committer = createDelayedCommitter<string>({
      commit,
      onSkip,
      onStart,
      shouldCommit: createNotYetFinishedCheck(readSpy),
    })
    return { commit, onSkip, onStart, readSpy, committer }
  }

  it('skips the handler when the order is already finished', async () => {
    const { commit, onSkip, onStart, committer } = setupGuarded(async () =>
      Promise.resolve('finished'),
    )
    committer.schedule(1, 'order-1')
    await vi.advanceTimersByTimeAsync(PICKUP_UNDO_MS)

    expect(onStart).toHaveBeenCalledWith(1)
    expect(commit).not.toHaveBeenCalled()
    expect(onSkip.mock.calls).toEqual([[1, 'order-1']])
    // marked committed: stays hidden, can't be scheduled again
    expect(committer.isHidden(1)).toBe(true)
    expect(committer.schedule(1, 'order-1')).toBe(false)
  })

  it('skips the handler when the order no longer exists', async () => {
    const { commit, onSkip, committer } = setupGuarded(async () =>
      Promise.resolve(null),
    )
    committer.schedule(1, 'order-1')
    await vi.advanceTimersByTimeAsync(PICKUP_UNDO_MS)
    expect(commit).not.toHaveBeenCalled()
    expect(onSkip).toHaveBeenCalledTimes(1)
  })

  it('commits when the order is still ready', async () => {
    const { commit, onSkip, readSpy, committer } = setupGuarded(async () =>
      Promise.resolve('ready'),
    )
    committer.schedule(1, 'order-1')
    await vi.advanceTimersByTimeAsync(PICKUP_UNDO_MS)

    expect(readSpy).toHaveBeenCalledWith(1)
    expect(commit.mock.calls).toEqual([[1, 'order-1']])
    expect(onSkip).not.toHaveBeenCalled()
  })

  it('commits when the status read fails', async () => {
    const { commit, onSkip, committer } = setupGuarded(async () =>
      Promise.reject(new Error('network')),
    )
    committer.schedule(1, 'order-1')
    await vi.advanceTimersByTimeAsync(PICKUP_UNDO_MS)

    expect(commit.mock.calls).toEqual([[1, 'order-1']])
    expect(onSkip).not.toHaveBeenCalled()
  })

  it('unmount flush checks the status too', async () => {
    const { commit, onSkip, committer } = setupGuarded(async () =>
      Promise.resolve('finished'),
    )
    const { win, doc } = fakePage()
    const cleanup = bindPageLifecycle(committer, win, doc)
    committer.schedule(1, 'order-1')
    cleanup()
    await vi.advanceTimersByTimeAsync(0)

    expect(commit).not.toHaveBeenCalled()
    expect(onSkip).toHaveBeenCalledTimes(1)
  })

  it('pagehide commits right away without the extra read', () => {
    const { commit, readSpy, committer } = setupGuarded(async () =>
      Promise.resolve('finished'),
    )
    const { win, doc } = fakePage()
    bindPageLifecycle(committer, win, doc)
    committer.schedule(1, 'order-1')
    win.dispatchEvent(new Event('pagehide'))

    expect(readSpy).not.toHaveBeenCalled()
    expect(commit).toHaveBeenCalledTimes(1)
  })
})
