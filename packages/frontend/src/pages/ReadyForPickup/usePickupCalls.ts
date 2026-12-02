import {
  PICKUP_CALL_EVENT,
  PICKUP_SCREEN_CHANNEL,
  parsePickupCall,
} from '@/data/pickupScreenChannel'
import { supabase } from '@/services/supabase'
import { useEffect, useRef, useState } from 'react'

export type PickupCall = { id: number; orderNumber: string }

export const PICKUP_CALL_MS = 5200
const MAX_QUEUE = 6

/**
 * /screen: listens for "Aufrufen" broadcasts and returns the call to show now.
 * Calls are queued and shown one after another for PICKUP_CALL_MS each.
 */
export const usePickupCalls = (enabled: boolean) => {
  const [queue, setQueue] = useState<PickupCall[]>([])
  const nextId = useRef(1)

  useEffect(() => {
    if (!enabled) return
    const channel = supabase
      .channel(PICKUP_SCREEN_CHANNEL, { config: { broadcast: { self: true } } })
      .on('broadcast', { event: PICKUP_CALL_EVENT }, ({ payload }) => {
        const orderNumber = parsePickupCall(payload)
        if (!orderNumber) return
        setQueue((current) => {
          // Pressing "Aufrufen" twice shouldn't show the number twice in a row.
          if (current[current.length - 1]?.orderNumber === orderNumber)
            return current
          if (current.length >= MAX_QUEUE) return current
          return [...current, { id: nextId.current++, orderNumber }]
        })
      })
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [enabled])

  const current = queue[0] ?? null

  useEffect(() => {
    if (!current) return
    const timer = setTimeout(
      () => setQueue((q) => (q[0]?.id === current.id ? q.slice(1) : q)),
      PICKUP_CALL_MS,
    )
    return () => clearTimeout(timer)
  }, [current])

  return current
}
