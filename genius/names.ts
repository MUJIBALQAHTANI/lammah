// Only fixed asset IDs can leave the browser. Spelling hints stay in the local profile.
export type Cheer = 'nice' | 'win' | 'hey' | 'up'
const originals = [
  ['معجب', 'moajeb', 'mujib mojeb mojib moejeb muejib mujab'],
  ['ريان', 'rayan', 'rayyan ryan rayaan'],
  ['نايف', 'naif', 'نائف nayef nayif naef'],
  ['نورة', 'noura', 'نوره nora nourah norah'],
  ['سارة', 'sara', 'ساره sarah'],
  ['ليان', 'layan', 'layaan lian'],
  ['سلمان', 'salman', 'salmaan'],
  ['فارس', 'faris', 'fares'],
]
const additions = [
  ['سمو', 'sumou', 'سموّ smw smo smoo somo somou somoo sumuw sumoo sumo sumu somu somow sumow smou'],
  ['محمد', 'muhammad', 'mohammed mohamad mohamed mohammad muhammed muhamad m7md'],
  ['عبدالله', 'abdullah', 'abdallah abdalla abdulla'],
  ['أحمد', 'ahmad', 'ahmed'],
  ['علي', 'ali', 'aly'],
  ['خالد', 'khalid', 'khaled'],
  ['عبدالرحمن', 'abdulrahman', 'abdurrahman abdulrahmen abdelrahman abdulrahmaan عبدالرحمان'],
  ['فهد', 'fahad', 'fahd'],
  ['سعود', 'saud', 'saoud sooud soud'],
  ['فيصل', 'faisal', 'faysal faisel'],
  ['سلطان', 'sultan', 'soltan'],
  ['تركي', 'turki', 'turky torki'],
  ['عمر', 'omar', 'umar'],
  ['بدر', 'badr', 'bader badar'],
  ['ماجد', 'majed', 'majid'],
  ['يوسف', 'yousuf', 'youssef yousef yusuf yosef'],
  ['عبدالعزيز', 'abdulaziz', 'abdelaziz abdulazez abdulazeez'],
  ['حمد', 'hamad', 'hamd'],
  ['إبراهيم', 'ibrahim', 'ibraheem ebrahim'],
  ['مشعل', 'mishal', 'meshal'],
  ['راكان', 'rakan', 'rakaan'],
  ['نواف', 'nawaf', 'nawwaf nawwaaf'],
  ['زياد', 'ziyad', 'ziad zeyad'],
  ['سعد', 'saad', 'sa3d'],
  ['عبيد', 'obaid', 'ubaid obayd'],
  ['جود', 'joud', 'jood jud'],
  ['ريم', 'reem', 'rim'],
  ['لين', 'leen', 'lin'],
  ['مها', 'maha', 'mahaa'],
  ['هيا', 'haya', 'hayah'],
  ['الجوهرة', 'jawhara', 'الجوهره الجوهرة aljawhara aljawharah'],
  ['حصة', 'hessa', 'حصه hessah hissa hissah'],
  ['لجين', 'lujain', 'lojain lujayn lujin loujain'],
  ['رهف', 'rahaf', 'rahf'],
  ['رغد', 'raghad', 'ragad'],
  ['ريتال', 'retal', 'rital reetal'],
  ['ريماس', 'remas', 'rimas'],
  ['العنود', 'alanoud', 'عنود anoud alanood alenoud anood'],
  ['عبير', 'abeer', 'abir'],
  ['دانة', 'dana', 'دانه دانا danah'],
  ['غلا', 'ghala', 'غلى gala'],
  ['رانيا', 'rania', 'ranya'],
  ['لارا', 'lara', 'laara'],
  ['مريم', 'maryam', 'mariam meryem'],
  ['فاطمة', 'fatima', 'فاطمه fatimah fatma'],
  ['جنى', 'jana', 'جنا janaa'],
  ['ديم', 'deem', 'dim'],
  ['لمى', 'lama', 'لما lamaa'],
  ['ملك', 'malak', 'melek'],
]
const plain = (s: string) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\p{M}ـ]/gu, '')
    .replace(/ٱ/g, 'ا')
    .replace(/ک/g, 'ك')
    .replace(/ی/g, 'ي')
export const bank = [...originals, ...additions].map(([name, key, aliases], i) => ({
  name,
  key,
  full: i < originals.length || key === 'sumou',
  aliases: [name, key, ...aliases.split(' ')],
  pic:
    [4, 7, 8, 2, 0, 1, 5, 11, 3][i] ??
    (i < 33 ? [4, 5, 6, 7, 8, 9, 10, 11, 15, 14][i % 10] : [0, 1, 2, 3, 12, 13, 14][i % 7]),
}))
export type VoiceEntry = (typeof bank)[number]
const entries = new Map<string, VoiceEntry>()
for (const entry of bank) for (const a of entry.aliases) entries.set(plain(a), entry)
// Match a whole compound first. Only use the first given name if the whole name isn't listed.
function firstNames(input: string) {
  const parts = plain(input).trim().split(/ +/)
  const clean = (k: string) => k.replace(/\p{N}+$/u, '')
  return [parts.join(''), clean(parts.join('')), clean(parts.slice(0, 2).join('')), clean(parts[0])]
}
export function lookupName(input: string) {
  for (const key of firstNames(input)) {
    const found = entries.get(key)
    if (found) return found
  }
}
const vocalised =
  'عَبْدُ الرَّحِيم|عَبْدُ الْمَلِك|عَبْدُ الرَّزَّاق|عَبْدُ الْمَجِيد|عَبْدُ الْكَرِيم|عَبْدُ الْمُحْسِن|عَبْدُ الإِلَه|عَبْدُ اللَّطِيف|مُهَنَّد|مُعَاذ|مُصْطَفَى|مَازِن|مَشَارِي|حَسَن|حُسَيْن|زَيْد|عُثْمَان|سَلِيم|سَالِم|عَزَّام|عَزِيز|هَاشِم|قَحْطَان|طَلَال|طَارِق|رَاشِد|يَاسِر|نَاصِر|صَالِح|سُهَيْل|أَنَس|مَالِك|لُؤَيّ|تَمِيم|بَاسِل|مُنِير|صَقْر|رَامِي|هَانِي|مُتْعِب|عَبَّاس|عَوَّاد|هَزَّاع|رَائِد|وَلِيد|وَائِل|جَاسِر|نَايِل|مُوسَى|عِيسَى|سَامِي|بَرَاء|مُصْعَب|أَيْمَن|عَبْدُ الرَّؤُوف|مِسْك|نُور|أَرْوَى|مَشَاعِل|شَهْد|نُوف|رُبَى|جَنَّات|رَانِيم|رُؤَى|رُقَيَّة|رَوَان|رَزَان|سَلْمَى|سَمَا|سُهَى|سَلَام|سَمَر|سُمَيَّة|شُوق|لَيْلَى|لَمِيس|مُنَى|مُنِيرَة|جَوَاهِر|صَفَا|هِنْد|نَجْد|نَجْلَاء|غَادَة|غَدِير|غَيْدَاء|أَمِيرَة|أَسْمَاء|وَعْد|وِجْدَان|رَهَام|دَالِيَا|دِيمَة|تَالَا|كِيَان|رَفِيف|وَتِين|جُورِي|جُمَانَة|مَيْس|سَحَر|عَائِشَة|آلَاء|آمِنَة|أَمَل|إِيمَان|خَدِيجَة|زَيْنَب|زَيْن|يَزِيد|أُسَامَة|رَيَّانَة|دَانِيَة|مَيَّار|هَاجَر|هَبَة|نَادِيَة|حَنِين|لُولُو|لَيَال|لُبْنَى|دَلَال|جَوْهَرَة|رَحْمَة|مَلَاك'
const hints = new Map<string, string>()
for (const name of vocalised.split('|')) {
  const key = plain(name).replace(/ /g, '')
  hints.set(key, name)
  if (key.endsWith('ة')) hints.set(key.slice(0, -1) + 'ه', name)
}
export function reading(input: string) {
  const n = input.trim()
  if (/[\u064B-\u0652]/u.test(n)) return n
  for (const s of firstNames(n)) if (hints.has(s)) return hints.get(s)!
  return n.replace(/\p{N}+$/u, '').trim()
}
export function validSpelling(text: string) {
  return /^[\p{L}\p{M}ـ ]{1,32}$/u.test(text) && /\p{L}/u.test(plain(text))
}
// Keep the shadda independent of the vowel. Combining marks stay attached to their letter.
export const vowels = ['َ', 'ُ', 'ِ', 'ْ', 'ّ', '']
export const spellingParts = (s: string) =>
  s.normalize('NFC').match(/[^\u064B-\u0652][\u064B-\u0652]*/gu) ?? []
export function vocalise(parts: string[], at: number, mark: string) {
  return parts
    .map((part, i) => {
      if (at !== i || !/^[ء-ي]/u.test(part) || !vowels.includes(mark)) return part
      const base = part[0]
      if (!mark) return base
      const double = part.includes('ّ')
      if (mark === 'ّ') return double ? part.replace('ّ', '') : base + 'ّ' + part.slice(1)
      return base + (double ? 'ّ' : '') + mark
    })
    .join('')
    .normalize('NFC')
}
const keyFor = (name: string) => 'genius:spokenName:' + name.trim().normalize().toLowerCase()
export function getReading(name: string) {
  try {
    return localStorage.getItem(keyFor(name)) || ''
  } catch {
    return ''
  }
}
export function storeReading(name: string, value: string) {
  try {
    if (!value) localStorage.removeItem(keyFor(name))
    else if (validSpelling(value)) localStorage.setItem(keyFor(name), value)
    else return false
    return true
  } catch {
    return false
  }
}
export function resolveName(name: string, override = getReading(name)) {
  const label = override.trim() || name
  const match = lookupName(label)
  // A fully vowelled manual spelling takes priority over an existing recording.
  const custom = !!override && /[\u064B-\u0652]/u.test(override)
  const entry = custom ? undefined : match
  const text = entry?.name ?? reading(label)
  return { entry, text, en: /^[a-z]/i.test(text) }
}
