import { classify, seasonData } from './model.js'
import s24 from './season2024.json' with { type: 'json' }
import s25 from './season2025.json' with { type: 'json' }
import s26 from './season2026.json' with { type: 'json' }

export const archive = { 2024: s24, 2025: s25, 2026: s26 }
const cache = new Map()
const pending = new Map()
let nextStart = 0

async function request(path) {
  // Разносим запросы по времени, включая быстрое переключение сезонов.
  const start = Math.max(Date.now(), nextStart)
  nextStart = start + 300
  await new Promise((resolve) => setTimeout(resolve, start - Date.now()))
  const response = await fetch('https://api.jolpi.ca/ergast/f1/' + path + '/', {
    signal: AbortSignal.timeout(7000),
  })
  if (!response.ok) throw new Error(String(response.status))
  return (await response.json()).MRData
}

function get(path) {
  const hit = cache.get(path)
  if (hit && Date.now() - hit.time < 900000) return Promise.resolve(hit.data)
  if (!pending.has(path)) {
    const work = request(path)
      .then((data) => {
        if (!data) throw new Error('JSON')
        if (+data.total > 0) cache.set(path, { time: Date.now(), data })
        return data
      })
      .finally(() => pending.delete(path))
    pending.set(path, work)
  }
  return pending.get(path)
}

export async function fetchSeason(year) {
  const parts = await Promise.all(
    ['races', 'driverstandings', 'constructorstandings'].map((route) => get(year + '/' + route)),
  )
  return seasonData(...parts)
}

export async function fetchResults(year, round) {
  const res = await get(year + '/' + round + '/results')
  return res.RaceTable.Races.flatMap(classify)
}
