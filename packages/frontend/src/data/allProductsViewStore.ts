// Geräte-lokale Ansicht der Seite "Alle Produkte" (Kacheln oder kompakte Liste).
// Im localStorage statt in Supabase, da es eine reine Anzeige-Vorliebe pro Gerät ist.

export type AllProductsView = 'grid' | 'list'

const STORAGE_KEY = 'cafe-all-products-view'

export const getAllProductsView = (): AllProductsView => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'list' ? 'list' : 'grid'
  } catch {
    return 'grid'
  }
}

export const setAllProductsView = (value: AllProductsView): void => {
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    /* ignore */
  }
}
