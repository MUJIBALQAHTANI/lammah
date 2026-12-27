import { type Word, words, byCat, letterWord, byId, titles } from './catalog'
import { CUP, stageAt, cupSize } from './challenges'
import { riddles, clueWords } from './riddles'
export type Config = { mode: number; cat: number; level: number; seconds: number; count: number }
export const defaults: Config = { mode: 1, cat: 29, level: 1, seconds: 60, count: 10 }
export const size = (level: number) => Math.min(4, level + 2)
export const sample = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
export function mix<T>(xs: T[]) {
  const a = xs.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export type Tile = { text?: string; art?: string }
export type Card = { title: string; stem: Tile; voice?: string; options: Tile[]; left?: Tile[]; kind: string }
export type Task = { card: Card; key: number[]; word: Word; form: string; explain?: string }
const txt = (text: string) => ({ text }),
  pic = (art: string) => ({ art })
const actionLines: Record<string, string> = {
  run: 'He is running.',
  walk: 'He is walking.',
  jump: 'He is jumping.',
  sit: 'He is sitting.',
  stand: 'He is standing.',
  eat: 'He is eating.',
  drink: 'He is drinking.',
  sleep: 'He is sleeping.',
  read: 'He is reading.',
  write: 'He is writing.',
  swim: 'He is swimming.',
  clap: 'He is clapping.',
  dance: 'He is dancing.',
  draw: 'She is drawing.',
}
const spelling = words.filter((w) => /^[a-zA-Z]{3,}$/.test(w.en))
const scenes = [
  ['The cat is sleeping.', 'القط ينام.', '2-0'],
  ['I like red apples.', 'أحب التفاح الأحمر.', '0-0'],
  ['He is drinking water.', 'هو يشرب الماء.', '13-6'],
  ['She has a book.', 'لديها كتاب.', '7-0'],
  ['The bird can fly.', 'يستطيع الطائر الطيران.', '13-12'],
  ['I see a lion.', 'أرى أسدًا.', '2-2'],
  ['The sun is hot.', 'الشمس حارّة.', '11-0'],
  ['We love our family.', 'نحب عائلتنا.', '5-10'],
  ['This is my pencil.', 'هذا قلم رصاصي.', '7-2'],
  ['He is running.', 'هو يركض.', '13-0'],
  ['I have two hands.', 'لديّ يدان.', '4-8'],
  ['She likes ice cream.', 'هي تحب المثلجات.', '8-15'],
  ['They play football.', 'هم يلعبون كرة القدم.', '13-10'],
  ['It is raining.', 'إنها تمطر.', '11-5'],
  ['I can swim.', 'أستطيع السباحة.', '13-11'],
  ['The baby is happy.', 'الطفل سعيد.', '5-4'],
  ['I see a star.', 'أرى نجمة.', '11-2'],
  ['The door is open.', 'الباب مفتوح.', '6-1'],
  ['We eat pancakes.', 'نأكل الفطائر.', '8-19'],
  ['The sky is blue.', 'السماء زرقاء.', '11-3'],
]
const situations = [
  ['لقيت صديقًا وتريد تحيته', '', 'Hello', ['Sorry', 'Good night', 'No']],
  ['كيف تحيّي صديقك في الصباح؟', '', 'Good morning', ['Good night', 'Good evening', 'Goodbye']],
  ['يسألك صديق عن حالك', 'How are you?', 'I am fine', ['Good night', 'No', 'Sorry']],
  ['يسألك صديق عن اسمك', 'What is your name?', 'My name is...', ['Goodbye', 'Good morning', 'I am fine']],
  ['تريد شكر صديق أعطاك هدية', '', 'Thank you', ['Sorry', 'No', 'Good night']],
  ['تريد الاعتذار', '', 'Sorry', ['Yes', 'Well done', 'Hello']],
  ['تدعو صديقك للعب', '', "Let's play", ['Good night', 'Thank you', 'Goodbye']],
  ['تريد تهنئة صديق أجاد العمل', '', 'Well done', ['Sorry', 'No', 'Goodbye']],
  ['تودّع صديقًا قبل النوم', '', 'Good night', ['Good morning', 'Hello', 'Please']],
] as const
export const illustrated = (w: Word) =>
  ![7, 18, 19, 20, 21, 3].includes(w.cat) &&
  ![
    'hot',
    'cold',
    'read',
    'close',
    'open',
    'cloudy',
    'rainy',
    'sky',
    'think',
    'approve',
    'nod',
    'disagree',
    'ask',
    'apologize',
    'give',
    'love',
    'say goodbye',
    'teacher',
    'student',
    'hair',
    'finger',
    'hand',
    'watch',
    'bag',
    'hat',
    'cap',
    'car',
    'van',
    'ship',
    'boat',
    'bird',
    'chicken',
    'meat',
    'coat',
    'jacket',
    'shirt',
    'T-shirt',
    'drink',
    'play',
    'back',
    'tired',
    'sleepy',
    'laugh',
    'smile',
    'happy',
    'excited',
    'eagle',
  ].includes(w.en)
export const visual = words.filter(illustrated)
const defaultsByLevel = (l: number) =>
  visual.filter((w) => w.level <= l + 1 && (!l ? [0, 1, 2, 4, 5, 8, 9, 10, 11, 13].includes(w.cat) : true))
const gaps = (w: Word) => Math.max(0, Math.floor(w.en.length / 2))
const key = (t: Tile) => t.text?.toLowerCase() || '@' + t.art
export function build(w: Word, form: string, l: number): Task {
  const n = size(l),
    cat = byCat[w.cat]
  const distract = (pool: Word[], test = (q: Word) => true) => {
    const candidates = mix(pool.filter((q) => w !== q && q.en !== w.en && test(q)))
    // Prefer familiar distractors for new readers. At higher levels favour
    // words close in spelling length to avoid giving the answer away.
    if (l < 2) candidates.sort((a, b) => Number(a.level > l + 1) - Number(b.level > l + 1))
    else if (l === 3)
      candidates.sort((a, b) => Math.abs(w.en.length - a.en.length) - Math.abs(w.en.length - b.en.length))
    return candidates.slice(0, n - 1)
  }
  function choose(
    title: string,
    stem: Tile,
    answer: Tile,
    others: Tile[],
    voice?: string,
    explain?: string,
  ): Task {
    const options = mix([answer, ...others.slice(0, n - 1)])
    if (new Set(options.map(key)).size !== options.length || options.length < 2)
      throw Error('duplicate ' + w.id + ' ' + form)
    return {
      word: w,
      form,
      card: { title, stem, voice, options, kind: 'pick' },
      key: [options.indexOf(answer)],
      explain,
    }
  }
  const other = () => distract(cat)
  const related = () => distract(cat, illustrated)
  if (form === 'clue') {
    const entry = riddles.get(w)!
    return choose('اختر الكلمة بالإنجليزية', txt(entry.text), txt(w.en), mix(entry.others).map(txt))
  }
  if (form === 'action') {
    const line = actionLines[w.en]
    return choose(
      'أي جملة تصف ما يفعله الطفل؟',
      pic(w.art),
      txt(line),
      distract(cat, (q) => !!actionLines[q.en]).map((q) => txt(actionLines[q.en])),
      undefined,
      line,
    )
  }
  if (form === 'picture')
    return choose(
      'اختر الصورة',
      txt(w.en),
      pic(w.art),
      related().map((q) => pic(q.art)),
      w.say,
    )
  if (form === 'listen')
    return choose(
      'اسمع واختر الصورة',
      {},
      pic(w.art),
      related().map((q) => pic(q.art)),
      w.say,
    )
  if (form === 'label')
    return choose(
      'ما الكلمة التي تصف الصورة؟',
      pic(w.art),
      txt(w.en),
      related().map((q) => txt(q.en)),
    )
  if (form === 'hear')
    return choose(
      'ما الكلمة التي سمعتها؟',
      {},
      txt(w.en),
      other().map((q) => txt(q.en)),
      w.say,
    )
  if (form === 'arabic')
    return choose(
      'اختر المعنى بالعربي',
      txt(w.en),
      txt(w.ar),
      other().map((q) => txt(q.ar)),
      w.say,
    )
  if (form === 'opposite')
    return choose(
      'اختر عكس الكلمة',
      txt(w.opposite!),
      txt(w.en),
      distract(cat, (q) => q.en !== w.opposite).map((q) => txt(q.en)),
    )
  if (form === 'lower')
    return choose(
      'اختر الحرف الصغير',
      txt(w.en),
      txt(w.en.toLowerCase()),
      other().map((q) => txt(q.en.toLowerCase())),
      w.say,
    )
  if (form === 'initial') {
    const a = letterWord(w)
    return choose(
      'بأي حرف تبدأ الكلمة؟',
      pic(a.art),
      txt(w.en),
      other().map((q) => txt(q.en)),
      a.say,
      a.en + ' · ' + w.en,
    )
  }
  if (form === 'letterPic')
    return choose(
      'أي صورة تبدأ بهذا الحرف؟',
      txt(w.en),
      pic(letterWord(w).art),
      other().map((q) => pic(letterWord(q).art)),
      w.say,
      letterWord(w).en,
    )
  if (form === 'first') {
    const en = w.en[0].toUpperCase()
    return choose(
      'اختر أول حرف مما تسمع',
      {},
      txt(en),
      mix([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter((x) => x !== en)).map(txt),
      w.say,
    )
  }
  if (form === 'gap') {
    const i = gaps(w),
      a = w.en.toUpperCase()
    return choose(
      'اختر الحرف الناقص',
      { text: a.slice(0, i) + ' _ ' + a.slice(i + 1), art: w.art },
      txt(a[i]),
      mix([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter((x) => x !== a[i])).map(txt),
    )
  }
  if (form === 'true' || form === 'yes') {
    const ok = Math.random() < 0.5,
      label = ok ? w : related()[0],
      pair = form === 'yes' ? ['نعم', 'لا'] : ['صح', 'خطأ']
    return choose(
      'هل تطابق الكلمة الصورة؟',
      { art: w.art, text: label.en },
      txt(pair[+!ok]),
      [txt(pair[+ok])],
      label.say,
    )
  }
  if (form === 'count')
    return choose(
      'How many apples?',
      pic('a' + w.ar),
      txt(w.ar),
      distract(cat, (q) => +q.ar <= 10).map((q) => txt(q.ar)),
    )
  if (['next', 'before', 'plus', 'minus'].includes(form)) {
    const k = +w.ar
    const text =
      form === 'next'
        ? 'After ' + cat[k - 1].en + '?'
        : form === 'before'
          ? 'Before ' + cat[k + 1].en + '?'
          : form === 'plus'
            ? k - 1 + ' plus 1 = ?'
            : k + 1 + ' minus 1 = ?'
    return choose(
      'اختر العدد الصحيح',
      txt(text),
      txt(w.ar),
      distract(cat, (q) => Math.abs(+q.ar - k) <= 5).map((q) => txt(q.ar)),
      undefined,
      text.replace('?', w.ar),
    )
  }
  if (form === 'reply') {
    const [title, line, answer, others] = situations.find((r) => r[2] === w.en)!
    return choose(
      title,
      { art: w.art, text: line },
      txt(answer),
      mix([...others]).map(txt),
      line ? byCat[20].find((a) => a.en === line)?.say : undefined,
    )
  }
  if (form === 'sentence') {
    const [en, ar, art] = scenes.find((row) => row[2] === w.art)!
    const parts = en.slice(0, -1).split(' ').map(txt)
    const options = mix(parts)
    if (options.every((x, i) => x === parts[i])) options.reverse()
    return {
      word: w,
      form,
      key: parts.map((x) => options.indexOf(x)),
      card: { title: 'رتّب الكلمات بالضغط', stem: { art, text: ar }, options, kind: 'order' },
      explain: en,
    }
  }
  if (form === 'odd') {
    const group = sample([0, 1, 2, 5, 11, 13].filter((i) => i !== w.cat && !(i <= 2 && w.cat <= 2)))
    return choose(
      'اكتشف الصورة المختلفة',
      {},
      pic(w.art),
      mix(byCat[group].filter(illustrated))
        .slice(0, 3)
        .map((q) => pic(q.art)),
      undefined,
      titles[w.cat],
    )
  }
  if (form === 'match') {
    const pool = mix([w, ...(illustrated(w) ? related() : other())])
    const left = pool.map((q) =>
      illustrated(w) ? pic(q.art) : txt(q.cat === 18 ? q.opposite! : q.cat === 3 ? q.en.toLowerCase() : q.ar),
    )
    const right = pool.map((q) => txt(q.en)),
      options = mix(right)
    return {
      word: w,
      form,
      key: right.map((x) => options.indexOf(x)),
      card: {
        title: w.cat === 18 ? 'وصّل كل كلمة بعكسها' : 'اضغط كل بطاقة ثم شريكتها',
        stem: {},
        left,
        options,
        kind: 'match',
      },
    }
  }
  return choose(
    'اختر الكلمة بالإنجليزية',
    txt(w.ar),
    txt(w.en),
    other().map((q) => txt(q.en)),
  )
}
export function forms(w: Word) {
  const f = w.cat === 3 ? ['lower', 'initial', 'letterPic', 'hear'] : ['arabic', 'english', 'hear']
  if (illustrated(w)) f.push('label', 'picture', 'listen', 'true', 'yes', 'match')
  if (w.cat === 4) {
    if (+w.ar <= 10) f.push('count')
    if (+w.ar > 0) f.push('next', 'plus')
    if (+w.ar < 100) f.push('before', 'minus')
  }
  if (riddles.has(w)) f.push('clue')
  if (w.cat === 16 && actionLines[w.en]) f.push('action')
  if (w.opposite) f.push('opposite', 'match')
  if (w.cat === 20 && situations.some((a) => a[2] === w.en)) f.push('reply')
  if (spelling.includes(w)) f.push('gap', 'first')
  if (scenes.some((a) => a[2] === w.art)) f.push('sentence')
  return f
}
// One shared twelve-question draw. Every player sees the same forms in the
// same order. Reserve the two riddle targets first to avoid repeating a word.
function cupDeck() {
  const rounds: Task[] = []
  return () => {
    if (!rounds.length) {
      const taken = new Set<string>()
      const pick = (from: Word[]) => {
        const w = sample(from.filter((a) => !taken.has(a.say)))
        taken.add(w.say)
        return w
      }
      const last = pick(clueWords)
      const clue = pick(clueWords.filter((x) => x.cat !== last.cat))
      const easy = defaultsByLevel(0),
        middle = visual.filter((x) => x.level === 2)
      const subjects = mix([1, 2, 5, 8, 9, 10, 11])
      const familiar = subjects.slice(-3).reverse()
      const task = (w: Word, form: string) => rounds.push(build(w, form, stageAt(rounds.length)))
      task(pick(easy.filter((x) => x.cat === familiar[0])), 'picture')
      task(pick(easy.filter((x) => x.cat === familiar[1])), 'listen')
      task(pick(easy.filter((x) => x.cat === familiar[2])), 'label')
      task(pick(byCat[0].slice(0, 9)), 'picture')
      task(pick(middle), 'english')
      task(pick(middle.filter((x) => x.cat !== 4)), 'listen')
      task(
        pick(spelling.filter((w) => w.level <= 2 && w.en.length >= 4 && w.en.length <= 6 && illustrated(w))),
        'gap',
      )
      task(pick(middle), 'label')
      task(pick(byCat[16].filter((w) => !!actionLines[w.en])), 'action')
      task(clue, 'clue')
      task(pick(spelling.filter((w) => w.en.length >= 8 && illustrated(w))), 'gap')
      task(last, 'clue')
      if (rounds.length !== cupSize) throw Error('Invalid cup length')
    }
    return rounds.shift()!
  }
}
export function deck(c: Config) {
  if (c.mode === CUP) return cupDeck()
  const l = c.level,
    group = c.mode === 4 ? 29 : c.cat
  let pool = byCat[group].length ? byCat[group] : defaultsByLevel(l)
  if (group === 29 && l >= 2) pool = pool.concat(byCat[20])
  if (group === 27) pool = spelling
  if (group === 28) pool = words.filter((w) => scenes.some((s) => s[2] === w.art))
  if (group === 25) pool = visual.filter((w) => [0, 1, 2, 5, 11, 13].includes(w.cat))
  if (group === 24) pool = pool.concat(byCat[3], byCat[18])
  if (group < 22 || group === 27) {
    const graded = pool.filter((w) => w.level <= l + 1)
    if (graded.length >= 4) pool = graded
  }
  if (l >= 2 && (group < 22 || group === 29 || group === 27)) {
    const advanced = pool.filter((w) => w.level >= l)
    if (advanced.length >= 6) pool = advanced
  }
  let puzzles: Word[] = []
  let bag: Word[] = [],
    prev = ''
  return (): Task => {
    if (group === 29 && l === 3 && prev !== 'clue' && Math.random() < 0.38) {
      if (!puzzles.length) puzzles = mix(clueWords)
      prev = 'clue'
      return build(puzzles.pop()!, prev, l)
    }
    if (!bag.length) bag = mix(pool)
    const w = bag.pop()!
    let fs =
      group === 22
        ? ['label', 'picture']
        : group === 23
          ? ['listen', 'hear']
          : group === 24
            ? ['match']
            : group === 25
              ? ['odd']
              : group === 27
                ? ['gap']
                : group === 28
                  ? ['sentence']
                  : w.cat === 3
                    ? ['initial', 'letterPic', 'lower', 'hear']
                    : w.cat === 18
                      ? ['opposite', 'match']
                      : forms(w).filter((f) => !['match', 'sentence'].includes(f) && (f !== 'clue' || l >= 2))
    if (l === 3 && group < 22 && riddles.has(w)) fs = ['clue', 'clue', 'english', 'hear']
    if (group === 20 && fs.includes('reply')) fs = ['reply']
    if (group === 16 && fs.includes('action') && l > 1) fs = ['action', 'hear', 'english']
    if (!l && illustrated(w) && group < 22)
      fs = ['picture', 'listen', 'yes', ...(w.cat === 4 ? ['count'] : [])]
    if (group === 29) {
      fs = ['picture', 'label', 'listen', ...(l > 0 ? ['english', 'arabic'] : []), ...(l > 1 ? ['hear'] : [])]
      if (l >= 2 && spelling.includes(w)) fs.push('first', 'gap')
      if (l === 3 && w.cat === 4) fs.push(+w.ar === 0 ? 'before' : 'plus')
      if (l >= 2 && w.cat === 20) fs = forms(w).includes('reply') ? ['reply'] : ['arabic', 'english', 'hear']
    }
    const form = sample(fs.length === 1 ? fs : fs.filter((f) => f !== prev))
    prev = form
    return build(w, form, l)
  }
}
