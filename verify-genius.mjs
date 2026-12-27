import { buildSync } from 'esbuild'
import { createRequire } from 'node:module'
import { existsSync, statSync, readFileSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
const target = join(mkdtempSync(join(tmpdir(), 'genius-')), 'bank.cjs')
buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents:
      "export * from './genius/questions'; export * from './genius/catalog'; export * from './genius/voicePack'; export * from './genius/names'; export * from './genius/daily'",
  },
  bundle: true,
  outfile: target,
  platform: 'node',
})
const { words, byCat, titles, forms, build, deck, defaults, size, guides, phrases, bank, makeHunt } =
  createRequire(import.meta.url)(target)
const validFile = (f) => assert(existsSync('public/g/' + f) && statSync('public/g/' + f).size > 1000, f)
const announcements = new Set([
  ...Object.values(guides),
  ...'again bravo count1 count2 count3 creative draw five go good great hey improve kafu last1 last10 leader lesson master next nice open owl perfect ready record retry solo star step ten three welcome win winner wow'.split(
    ' ',
  ),
])
for (const { key, full } of bank) {
  if (full) for (const type of ['win', 'up', 'hey', 'nice']) announcements.add(type + '-' + key)
  if (!full || key === 'sumou') announcements.add('name-' + key)
}
for (const key of ['arrange', 'find-letter', 'solved', 'chest']) announcements.add(key)
for (const f of ['treasure.webp', 'treasure-items.webp']) validFile(f)
for (let level = 0; level < 4; level++) assert.equal(makeHunt('2026-12-27', level).length, 5)
const spokenPhrases = new Set([...Object.values(phrases), 'after', 'before', 'plus', 'minus'])
const cues = ['hoot', 'flap', 'soft', 'trophy', 'award']
for (const key of announcements) validFile('ar/' + key + '.mp3')
for (const key of spokenPhrases) validFile('phrases/' + key + '.mp3')
for (const key of cues) validFile('sfx/' + key + '.mp3')
function verifyVoice(q) {
  const { card, form, explain } = q
  assert(guides[card.title] || phrases[card.title], 'Missing voice prompt: ' + card.title)
  if (card.voice) validFile('en/' + card.voice + '.mp3')
  if (form === 'action' || form === 'sentence') assert(phrases[explain], 'Missing sentence: ' + explain)
}
const ids = new Set(),
  pics = new Set(),
  voices = new Set(),
  items = new Set(),
  concepts = new Set()
const count = {},
  perCategory = Array(30).fill(0)
for (const w of words) {
  assert(!ids.has(w.id))
  ids.add(w.id)
  assert((/^[a-zA-Z]/.test(w.en) && /[ء-ي]/.test(w.ar)) || w.cat === 4)
  assert(w.example && w.meaning && w.cat >= 0 && w.cat < 22 && w.level >= 1 && w.level <= 4)
  validFile('en/' + w.say + '.mp3')
  validFile('ex/' + w.id + '.mp3')
  voices.add(w.say)
  const m = w.art.match(/^(\d+)-(\d+)$/)
  if (m) {
    assert(+m[1] < 16 && +m[2] < 25)
    validFile(m[1] + '.webp')
  } else assert(/^(l[A-Z]|[cohsnqd]\d+)$/.test(w.art))
  pics.add(w.art)
  const k = w.en.toLowerCase()
  concepts.add(k)
  for (const f of forms(w)) {
    const id = k + '|' + (f === 'yes' ? 'true' : f)
    if (items.has(id)) continue
    for (let l = 0; l < 4; l++) {
      const q = build(w, f, l),
        c = q.card
      assert(c.title && q.key.length && q.key.every((i) => i >= 0 && i < c.options.length))
      verifyVoice(q)
      if (c.kind === 'match' || c.kind === 'order') {
        assert.equal(q.key.length, c.options.length)
        assert.equal(new Set(q.key).size, c.options.length)
        if (c.left) assert.equal(c.left.length, c.options.length)
      }
      if (c.kind === 'pick') {
        assert.equal(c.options.length, ['true', 'yes'].includes(f) ? 2 : size(l), id)
        assert.equal(new Set(c.options.map((x) => x.text || x.art)).size, c.options.length, id)
        if (c.stem.text && !['true', 'yes', 'reply'].includes(f))
          assert.notEqual(c.options[q.key[0]].text, c.stem.text, id)
      }
    }
    items.add(id)
    perCategory[w.cat]++
    count[f] = (count[f] || 0) + 1
  }
}
for (let i = 0; i < 18; i++) validFile(i + '.webp')
for (let cat = 0; cat < 30; cat++)
  for (let level = 0; level < 4; level++) {
    const take = deck({ ...defaults, cat, level })
    for (let i = 0; i < 60; i++) {
      const q = take()
      verifyVoice(q)
      assert(q.card.options.length >= 2)
    }
  }
assert(count.clue >= 60)
for (const cat of [1, 2, 5, 8, 9, 10, 11, 29]) {
  for (const level of [0, 1, 2, 3]) {
    const take = deck({ ...defaults, cat, level })
    for (let i = 0; i < 60; i++) {
      const q = take()
      if (level < 2) assert(q.word.level <= level + 1 && q.form !== 'clue')
      if (level === 3 && q.form !== 'clue') assert(q.word.level >= 3)
    }
  }
}
for (const file of ['gems.webp', 'cup.webp', 'readex-pro.woff2', 'nunito.woff2']) validFile(file)
for (let i = 0; i < 200; i++) {
  const take = deck({ mode: 6, count: 12, level: 0, seconds: 120, cat: 29 })
  const draw = Array.from({ length: 12 }, take)
  assert.equal(new Set(draw.map((q) => q.word.say)).size, 12)
  assert.equal(draw.filter((q) => q.form === 'clue').length, 2)
  for (const [index, q] of draw.entries()) {
    verifyVoice(q)
    assert.equal(q.card.kind, 'pick')
    assert.equal(q.card.options.length, 2 + Math.floor(index / 4))
    if (q.form === 'clue') {
      assert.equal(q.card.options[q.key[0]].text, q.word.en)
      assert(
        !q.card.stem.text
          .toLowerCase()
          .split(/[^a-z]+/)
          .includes(q.word.en.toLowerCase()),
        q.word.en,
      )
    }
  }
}
const digest = createHash('sha256')
  .update(
    JSON.stringify(words.map((w) => [w.id, w.en, w.ar, w.cat, w.art, w.example, w.meaning, w.say, w.level])),
  )
  .digest('hex')
const guard = 'genius/catalog.sha256'
if (existsSync(guard))
  assert.equal(
    digest,
    readFileSync(guard, 'utf8').trim(),
    'Inspect changes to translations, artwork IDs and categories before updating the reviewed digest',
  )
assert(concepts.size >= 500 && items.size >= 1500)
const report = {
  digest,
  concepts: concepts.size,
  entries: words.length,
  artRefs: pics.size,
  wordsAudio: voices.size,
  sentenceAudio: words.length,
  englishPrompts: spokenPhrases.size,
  recordedNames: bank.length,
  arabicPrompts: announcements.size,
  effects: cues.length,
  questions: items.size,
  count,
  sections: titles.map((title, i) => ({
    title,
    entries: byCat[i].length,
    questions: perCategory[i],
    images: byCat[i].length,
    wordClips: byCat[i].length,
    examples: byCat[i].length,
    coverage: byCat[i].length ? '100% assets' : 'interactive',
    testedLevels: 4,
  })),
}
console.log(JSON.stringify(report, null, 2))
