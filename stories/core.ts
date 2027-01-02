export const categories =
  'الاستراحات|الكشتات والبر|العائلة|الأعراس والمناسبات|المدرسة والجامعة|الدوام والشركات|السفر والمطارات|المطاعم والمقاهي|الفنادق والشاليهات|السيارات والرحلات|الأسواق والمراكز التجارية|كرة القدم والمنافسات|المخيمات والحياة البرية|القرى والأحياء|مواقف خليجية|القصور والممالك|الكنوز والآثار|غموض خفيف|السرقات الخيالية|الأساطير النادرة'.split(
    '|',
  )
export const modes = [
  'التحقيق الكلاسيكي',
  'التحقيق السريع',
  'الخائن بيننا',
  'المحقق المحترف',
  'محكمة العائلة',
  'بطولة لمّة',
  'واحد ضد واحد | المحقق والمتهم',
  'وحّدوا أقوالكم | ضد أبو ناصر',
  'المحقق الوحيد',
]
export const levels=['مبتدئ','متوسط','محترف','خبير','أسطوري']
export const registry=modes.map((name,id)=>({
 id,name,min:[4,3,4,4,4,4,2,2,3][id],max:[12,12,12,12,12,12,2,2,3][id],
 suspects:id===6?1:2, automated:id===7, tournament:[5,6,8].includes(id),
 distribution:id===6?[50,50]:id===7?[100]:id===2?[0,0,50,50]:[40,40,10,10],
 voting:id===7?'threshold':id===6?'binary':'jury',rotation:'least turns',disconnect:'reserve until end',
 pack:id===4?'family':'validated',evidence:id>=6?'complete':'split'
}))
export const playable=(id:number,n:number)=>!!registry[id] && n>=registry[id].min&&n<=registry[id].max
export const cast = [
  'أبو ناصر',
  'فهد',
  'نورة',
  'القاضي أبو راشد',
  'أمين المحكمة سعد',
  'راعي الملفات بدر',
  'الشاهد حمود',
  'خبيرة الأدلة منال',
  'المحامي سلمان',
  'المخبر ظل',
  'المذيع طارق',
  'أم سليمان',
]
export const verdicts = ['بريئان', 'مذنبان', 'الأول فقط', 'الثاني فقط']
export const verdict = (v: number, names: string[]) =>
  names.length===1 ? (v===0?'براءة':v===1?'إدانة':'بدون حكم') :
  ['براءة الاثنين', 'مسؤولية الاثنين', 'مسؤولية ' + names[0] + ' فقط', 'مسؤولية ' + names[1] + ' فقط'][v] ??
  'لا أغلبية'
export const results = {
  EXPLAINED_CONTRADICTION:'اختلاف له تفسير',
  MATCH: 'تطابق',
  PARTIAL_MATCH: 'توافق جزئي',
  CONTRADICTION: 'تناقض',
  UNKNOWN: 'غير محسوم',
  NOT_APPLICABLE: 'لا تنطبق',
  UNVERIFIED: 'للنقاش',
}
export const unknown = ['لا أعرف', 'ما أتذكر', 'ما كنت حاضر']
export type Q = {
  id: string
  text: string
  options: string[]
  kind: string
  tag: string
  after?: string
  proof?: number
  precision?:number
  label?:string
  limit: number
}
export function canonical(q: Q, v: string, side: number, ids: string[]) {
  if (!v || unknown.includes(v)) return ''
  if (q.kind === 'person' && (v === 'أنا' || v === 'شريكي')) return ids[v === 'أنا' ? side : 1 - side]
  if (q.kind === 'side') return (v === 'على يميني' ? 1 : 0) ^ side ? 'R' : 'L'
  if (q.kind === 'set') return [...new Set(v.split('|'))].sort().join('|')
  return v
}
export function compare(q: Q, a: string, b: string, ids: string[]): keyof typeof results {
  if (!a || !b || unknown.slice(0, 2).includes(a) || unknown.slice(0, 2).includes(b)) return 'UNKNOWN'
  if ([a, b].includes(unknown[2])) return 'NOT_APPLICABLE'
  if (q.kind === 'open') return 'UNVERIFIED'
  if (q.kind === 'own' && a !== b) return 'NOT_APPLICABLE'
  const l = canonical(q, a, 0, ids),
    r = canonical(q, b, 1, ids)
  if (l === r) return 'MATCH'
  if (q.kind === 'set' && l.split('|').some((v) => r.split('|').includes(v))) return 'PARTIAL_MATCH'
  if (q.kind === 'time') {
    const span = (x:string)=>x.split('–').map(t=>{const [h,m]=t.replace(/[^0-9:]/g,'').split(':').map(Number);return h*60+m})
    const [x, y = x] = span(l),
      [z, w = z] = span(r)
    if (![x,y,z,w].every(Number.isFinite)) return 'UNKNOWN'
    if (Math.abs(x-z)<= (q.precision??0))return 'PARTIAL_MATCH'
    if (Math.max(x, z) <= Math.min(y, w)) return 'PARTIAL_MATCH'
  }
  return 'CONTRADICTION'
}
export function options(q: Q, i: number, names: string[]) {
  return q.options.map((v) => ({ value: v, label: v === 'شريكي' ? names[1 - i] : v }))
}
export function clean(value: unknown, n = 100) {
  if (typeof value !== 'string' || value.length > n * 3) return ''
  const s = value.normalize('NFKC').trim().replace(/\s+/gu, ' ')
  if (!s || s.length > n || /[^\p{L}\p{M}\p{N} .,،!؟?ـ\-:]/u.test(s) || !/[\p{L}\p{N}]/u.test(s)) return ''
  const norm = s
    .replace(/[\p{M}ـ ]/gu, '')
    .replace(/[أآإ]/g, 'ا')
    .toLowerCase()
  return /http|www|كلب|حمار|غبي|زبالة|تافه|كسام|منيوك|شرموط|fuck|shit|bitch/.test(norm) ? '' : s
}
export function winner(votes: number[]) {
  const counts = verdicts.map((_, i) => votes.filter((v) => v === i).length)
  const m = Math.max(...counts)
  return counts.filter((v) => v === m).length === 1 ? counts.indexOf(m) : -1
}
export const guilty = (v: number, i: number) => v === 1 || v === i + 2
export const phases: Record<string, string> = {
  lobby: 'المجلس',
  plan: 'الاتفاق السري',
  ask: 'الاستجواب',
  reveal: 'كشف الأقوال',
  defend: 'المواجهة',
  vote: 'الحكم السري',
  jury: 'حكم المجلس',
  end: 'فتح الملف',
}
export const settings = {
  minutes: 5,
  mode: 0,
  level:1,
  count: 10,
  plan: 90,
  seconds: 12,
  defend: 55,
  vote: 25,
  detective: 0,
  pack: -1,
  memory: true,
  local: false,
  rounds: 3,
}
export function rules(o: typeof settings) {
 const c=custom(o)
 if(!o.minutes)return {...c,reveal:c.mode===1?5:7}
 const total=o.minutes*60,short=o.minutes===3,long=o.minutes===8
 const reveal=short?3:long?7:5
 const vote=c.mode===7?0:short?14:long?36:25
 const defend=short?18:long?68:38
 const count=short&&c.mode!==1?Math.min(c.count,9):c.count
 const plan=Math.min(Math.floor(total*.3),total-5-vote-defend-count*(8+reveal))
 const seconds=Math.floor((total-5-plan-vote-defend)/count)-reveal
 return {...c,count,plan,seconds,reveal,vote,defend:total-5-plan-vote-count*(seconds+reveal)}
}
function custom(o: typeof settings) {
  if(o.mode===6)return {...o,rounds:o.rounds===2?2:4,plan:Math.min(60,o.plan)}
  if(o.mode===8)return {...o,rounds:o.rounds===6?6:3}
  if(o.mode===7)return {...o,detective:0,plan:Math.max(60,Math.min(o.plan,90)),seconds:[15,13,12,10,8][o.level],count:[8,9,10,11,12][o.level]}
  return o.mode === 1
    ? { ...o, count: 5, plan: 45, seconds: 10, defend: 30, vote: 18 }
    : o.mode === 3
      ? { ...o, count: 12, seconds: 15, memory: true }
      : o.mode === 4
        ? { ...o, seconds: 15, memory: false }
        : o
}
export const pick = <T>(a: T[], rnd = Math.random) => a[Math.floor(rnd() * a.length)]
export function shuffle<T>(a: T[], rnd = Math.random) {
  a = a.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const stamp = (m: number) =>
  String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
