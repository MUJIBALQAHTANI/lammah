import { byCat, words } from './catalog'
import { fx } from './audio'
const empty = () => ({
  seen: {},
  known: {},
  due: {},
  favorite: {},
  lessons: {},
  events: [],
  badges: [],
  stars: 0,
  wins: 0,
  chests: 0,
  treasureDay: '',
  keys: [0, 0, 0, 0],
  cupBest: 0,
  cupPlays: 0,
  streak: 0,
  max: 0,
  listen: 0,
  memory: 0,
  best: {},
  perfect: false,
  four: false,
})
export const read = (id: string) => ({
  ...empty(),
  ...JSON.parse(localStorage.getItem('genius:' + id) || '{}'),
})
export const stages = [
  'المستكشف',
  'المتعلم الذكي',
  'بطل الكلمات',
  'فارس الحروف',
  'صائد النجوم',
  'خبير الإنجليزية',
  'العبقري الصغير',
  'ملك العباقرة',
]
export const badges = [
  'أول إجابة',
  'أول انتصار',
  'خمس متتالية',
  'عشر متتالية',
  '٢٥ كلمة',
  '٥٠ كلمة',
  '١٠٠ كلمة',
  'فارس الحروف',
  'خبير الألوان',
  'صديق الحيوانات',
  'بطل الاستماع',
  'بطل الذاكرة',
  'بلا أخطاء',
  'أول درس',
  'ملك المضمار',
]
export const mastered = (s: any) => words.filter((w) => s.known[w.id] >= 3)
export const review = (s: any) => words.filter((w) => s.due[w.id]).sort((a, b) => s.due[a.id] - s.due[b.id])
export function record(id: string, event: any) {
  const s = read(id)
  if (s.events.includes(event.id)) return s
  // Sequential, durable gate independent of the rolling race-event cache.
  if (event.treasure) {
    const { day, level, index } = event.treasure
    if (
      day < s.treasureDay ||
      !Number.isInteger(level) ||
      level < 0 ||
      level > 3 ||
      !Number.isInteger(index) ||
      index < 0 ||
      index > 4
    )
      return s
    if (day !== s.treasureDay) {
      s.treasureDay = day
      s.keys = [0, 0, 0, 0]
    }
    if (s.keys[level] !== index) return s
    s.keys[level]++
    if (index === 4) s.chests++
    // Hints and retries count towards collection, never towards a race or a perfect streak.
    s.stars++
  }
  s.events = [...s.events.slice(-249), event.id]
  const w = event.word
  if (w) s.seen[w] = true
  if (event.starLesson && !s.lessons[event.starLesson]) {
    s.lessons[event.starLesson] = true
    s.stars += 5
  }
  if (event.favorite) s.favorite[w] = !s.favorite[w]
  if (event.ok === true) {
    s.stars++
    s.streak++
    s.max = Math.max(s.max, s.streak)
    if (w) {
      s.known[w] = (s.known[w] || 0) + 1
      if (s.known[w] >= 3) delete s.due[w]
      else if (s.due[w]) s.due[w] = Date.now() + [0, 1800000, 86400000][s.known[w]]
    }
    if (['hear', 'listen'].includes(event.form)) s.listen++
    if (event.memory) s.memory++
  }
  if (event.reviewOnly && w) {
    s.due[w] = Date.now()
  }
  if (event.ok === false) {
    if (w) {
      s.tried ??= {}
      s.tried[w] = (s.tried[w] || 0) + 1
    }
    s.streak = 0
    if (w) {
      s.known[w] = 0
      s.due[w] = Date.now()
    }
  }
  if (event.result) {
    const r = event.result
    if (!event.training && !event.tied && r.place === 1 && event.rivals > 0 && r.right > 0) {
      s.wins++
      if (event.rivals === 3) s.four = true
    }
    if (!event.training && r.right >= 5 && !r.wrong) s.perfect = true
    if (r.points != null) {
      s.cupBest = Math.max(r.points, s.cupBest)
      if (r.right + r.wrong === 12) s.cupPlays++
    }
    s.best[event.code] = Math.max(r.points ?? r.right, s.best[event.code] || 0)
  }
  const count = Object.keys(s.seen).length,
    all = (i: number) => byCat[i].every((w) => s.known[w.id] >= 3)
  const checks = [
    s.max > 0,
    s.wins > 0,
    s.max >= 5,
    s.max >= 10,
    count >= 25,
    count >= 50,
    count >= 100,
    all(3),
    all(0),
    all(5),
    s.listen >= 5,
    s.memory >= 3,
    s.perfect,
    Object.keys(s.lessons).length,
    s.four,
  ]
  for (const [i, ok] of checks.entries())
    if (ok && !s.badges.includes(i)) {
      s.badges.push(i)
      window.dispatchEvent(new CustomEvent('award', { detail: badges[i] }))
      fx('award')
    }
  localStorage.setItem('genius:' + id, JSON.stringify(s))
  return s
}
