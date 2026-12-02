// Geräte-lokale Ansicht der Kasse "Neue Bestellung" (Kacheln oder kompakt).
// Im localStorage statt in Supabase, da es eine reine Anzeige-Vorliebe pro Gerät ist.

export type NewOrderView = 'tiles' | 'compact'

const STORAGE_KEY = 'cafe-new-order-view'

export const getNewOrderView = (): NewOrderView => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'compact' ? 'compact' : 'tiles'
  } catch {
    return 'tiles'
  }
}

export const setNewOrderView = (value: NewOrderView): void => {
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    /* ignore */
  }
}
