import { useSyncExternalStore } from 'react'

const subscribe = (onChange: () => void) => {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

const getSnapshot = () => navigator.onLine

/**
 * Browser online status (navigator.onLine + online/offline events).
 * `false` reliably means "no network"; `true` only means "some network" —
 * requests can still fail on bad WiFi, so keep normal error handling.
 */
export const useOnlineStatus = () =>
  useSyncExternalStore(subscribe, getSnapshot, () => true)
