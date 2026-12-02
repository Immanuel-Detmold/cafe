import { supabase } from '@/services/supabase'

/**
 * Supabase Realtime **broadcast** channel between "Aufrufen" (staff view,
 * /screen popover, Audio page) and the public /screen display, which shows the
 * called number as a big overlay. No DB table involved. Public channel: works
 * with the anon key, so /screen only shows payloads that look like an order number.
 */
export const PICKUP_SCREEN_CHANNEL = 'pickup-screen'
export const PICKUP_CALL_EVENT = 'call'

export type PickupCallPayload = { orderNumber: string }

/** Accepts only short digit strings (the display is public, the channel too). */
export const parsePickupCall = (payload: unknown): string | null => {
  if (!payload || typeof payload !== 'object') return null
  const value = (payload as { orderNumber?: unknown }).orderNumber
  const text =
    typeof value === 'number' || typeof value === 'string'
      ? String(value).trim()
      : ''
  return /^\d{1,4}$/.test(text) ? text : null
}

/**
 * Tells /screen that `orderNumber` is being called. Fire-and-forget: a failed
 * broadcast must never block or fail the spoken announcement.
 */
export const broadcastPickupCall = async (orderNumber: string | number) => {
  const payload: PickupCallPayload = { orderNumber: String(orderNumber) }
  if (!parsePickupCall(payload)) return
  // realtime-js returns the existing channel for a topic; on /screen itself
  // that is the subscribed one (broadcast.self = true shows the own call).
  const existing = supabase
    .getChannels()
    .find((c) => c.topic === `realtime:${PICKUP_SCREEN_CHANNEL}`)
  try {
    if (existing && existing.state === 'joined') {
      await existing.send({
        type: 'broadcast',
        event: PICKUP_CALL_EVENT,
        payload,
      })
      return
    }
    const channel = existing ?? supabase.channel(PICKUP_SCREEN_CHANNEL)
    await channel.httpSend(PICKUP_CALL_EVENT, payload)
    if (!existing) void supabase.removeChannel(channel)
  } catch (error) {
    console.warn('Pickup screen broadcast failed', error)
  }
}
