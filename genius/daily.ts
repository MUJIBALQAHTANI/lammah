import { visual } from './questions'
// One calendar for families playing in different time zones. A run keeps its starting date.
export function dayKey(ms = Date.now()) {
  return new Date(ms + 3 * 3600000).toISOString().slice(0, 10)
}
export const bands = [
  [3, 4],
  [4, 5],
  [5, 7],
  [7, 9],
]
const pool = visual.filter((w) => w.cat !== 4 && /^[a-z]{3,9}$/i.test(w.en))
export function makeHunt(day: string, level: number) {
  let seed = level + 23
  for (const c of day) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0
  const shuffle = <T>(xs: T[]) => {
    const out = [...xs]
    for (let i = out.length - 1; i > 0; i--) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const j = Math.floor((seed / 4294967296) * (i + 1))
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }
  const [min, max] = bands[level]
  const all = shuffle(pool.filter((w) => w.en.length >= min && w.en.length <= max))
  const topics = new Set<number>(),
    chosen = new Set<string>()
  return all
    .filter((w) => {
      if (topics.has(w.cat) || chosen.has(w.en.toLowerCase())) return false
      topics.add(w.cat)
      chosen.add(w.en.toLowerCase())
      return true
    })
    .slice(0, 5)
    .map((word) => {
      const target = word.en.toUpperCase()
      const extra = shuffle([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter((x) => !target.includes(x))).slice(
        0,
        level,
      )
      const tiles = shuffle([...target, ...extra])
      if (tiles.join('').includes(target)) {
        const first = tiles.join('').indexOf(target)
        const other = tiles.findIndex((v, i) => i > first && v !== target[0])
        if (other !== -1) [tiles[first], tiles[other]] = [tiles[other], tiles[first]]
      }
      return { word, target, tiles }
    })
}
export function assist(tiles: string[], target: string, picks: number[], hint: boolean) {
  let i = 0
  while (i < picks.length && tiles[picks[i]] === target[i]) i++
  const prefix = picks.slice(0, i)
  if (hint && i < target.length)
    prefix.push(tiles.findIndex((v, k) => v === target[i] && !prefix.includes(k)))
  return prefix
}
export function keysFor(s: any, day: string, level: number): number {
  return s.treasureDay === day ? (s.keys?.[level] ?? 0) : 0
}
