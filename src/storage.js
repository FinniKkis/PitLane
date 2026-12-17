import { seasons } from './model.js'

const key = 'pitlane.v1'
export function restore() {
  const defaults = { year: seasons[0], favorites: [], notes: {} }
  try {
    const state = JSON.parse(localStorage.getItem(key))
    if (!state) return defaults
    return {
      year: seasons.includes(state.year) ? state.year : defaults.year,
      favorites: Array.isArray(state.favorites)
        ? state.favorites.filter((v) => typeof v === 'string')
        : [],
      notes: Object.fromEntries(
        Object.entries(state.notes || {}).filter(([, v]) => typeof v === 'string'),
      ),
    }
  } catch {
    return defaults
  }
}

export function save(state) {
  try {
    localStorage.setItem(key, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
