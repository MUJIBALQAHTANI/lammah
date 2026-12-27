import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'
import { createRequire } from 'node:module'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const out = join(mkdtempSync(join(tmpdir(), 'race-')), 'race.cjs')
buildSync({ entryPoints: ['geniusServer.ts'], outfile: out, bundle: true, platform: 'node' })
const { Race, compare } = createRequire(import.meta.url)(out)
function lobby(n) {
  const room = new Race()
  const players = Array.from({ length: n }, (_, i) => {
    const p = {
      room,
      id: 'p' + i,
      name: 'Player' + i,
      pic: i,
      ws: {
        readyState: 1,
        bufferedAmount: 0,
        send(x) {
          this.last = JSON.parse(x)
        },
      },
    }
    room.members.push(p)
    room.seat(p)
    p.ready = true
    return p
  })
  return { room, players }
}
function start(room, t = 1000) {
  room.command(room.leader(), { op: 'start' }, t)
  assert.equal(room.phase, 'load')
  for (const p of room.seats) room.command(p, { op: 'loaded', round: room.round }, t + 20)
  room.advance(t + 100)
  assert.equal(room.phase, 'count')
  room.advance(room.start)
  assert.equal(room.phase, 'play')
  room.broadcast(room.start)
}
function attempt(room, p, ok = true) {
  const q = room.task(p)
  return {
    op: 'answer',
    round: room.round,
    token: p.progress.token,
    pick: ok ? q.key : [(q.key[0] + 1) % q.card.options.length],
  }
}
for (let n = 1; n <= 4; n++)
  test('synchronised countdown, score and expiry at ' + n + ' seats', () => {
    const { room, players } = lobby(n)
    start(room)
    assert.equal(room.end - room.start, 60000)
    for (const p of players) {
      const q = p.ws.last.card
      assert.deepEqual(q, players[0].ws.last.card)
      assert(!q.key && !q.word)
      const msg = attempt(room, p)
      room.command(p, msg, room.start + 1)
      room.command(p, msg, room.start + 2)
      assert.equal(p.progress.right, 1)
    }
    room.command(players[0], attempt(room, players[0]), room.end)
    assert.equal(room.phase, 'result')
    assert.ok(room.results.every((r) => r.place === 1 && r.right === 1))
  })
test('two spectators, denied forged answer, seat rotation and replay', () => {
  const { room, players: p } = lobby(6)
  assert.equal(room.seats.length, 4)
  start(room)
  for (const spectator of p.slice(4)) {
    const s = spectator.ws.last
    assert(!s.token && !s.card && !s.feedback)
    room.command(spectator, attempt(room, p[0]), room.start + 10)
    assert(!spectator.progress)
  }
  assert.equal(p[0].progress.right, 0)
  const previous = room.round
  room.advance(room.end)
  room.advance(room.due)
  assert.deepEqual(
    room.seats.map((x) => x.id),
    ['p2', 'p3', 'p4', 'p5'],
  )
  room.seats.forEach((m) => (m.ready = true))
  start(room, 100000)
  assert.notEqual(room.round, previous)
  room.command(p[2], { ...attempt(room, p[2]), round: previous }, room.start + 10)
  assert.equal(p[2].progress.right, 0)
})
test('leader privileges, no late seats, timeout for missing resources', () => {
  const { room, players: p } = lobby(2)
  room.command(p[1], { op: 'settings', config: { ...room.config, level: 3 } }, 50)
  assert.equal(room.config.level, 1)
  room.command(p[0], { op: 'start' }, 100)
  room.advance(13000)
  assert.equal(room.phase, 'lobby')
  p[0].ws = null
  assert.equal(room.leader(), p[1])
  room.remove(p[0])
  start(room, 14000)
  room.seat(p[0])
  assert.equal(room.seats.length, 1)
})
test('correction lock, stale token and input validation', () => {
  const {
    room,
    players: [p],
  } = lobby(1)
  start(room)
  const t = room.start
  room.command(p, { ...attempt(room, p), pick: [-1], right: 1000 }, t)
  assert.equal(p.progress.index, 0)
  const miss = attempt(room, p, false)
  room.command(p, miss, t + 1)
  assert.equal(p.progress.wrong, 1)
  room.command(p, attempt(room, p), t + 1299)
  assert.equal(p.progress.right, 0)
  room.command(p, miss, t + 1600)
  assert.equal(p.progress.wrong, 1)
  room.command(p, attempt(room, p), t + 1700)
  assert.equal(p.progress.right, 1)
})
test('race finish and private memory board', () => {
  for (const mode of [0, 2, 3, 4, 5]) {
    const {
      room,
      players: [p],
    } = lobby(1)
    room.config.mode = mode
    room.config.count = mode === 2 ? 10 : 5
    start(room)
    let t = room.start
    if (mode === 3) {
      assert(room.tiles.length && p.ws.last.card.options.every((x) => !Object.keys(x).length))
      for (let i = 0; i < room.tiles.length; i++) {
        if (p.progress.pairs.includes(i)) continue
        const other = room.tiles.findIndex((a, j) => a.id === room.tiles[i].id && i !== j)
        for (const flip of [i, other]) {
          const message = { op: 'answer', round: room.round, token: p.progress.token, flip }
          room.command(p, message, t)
          room.command(p, message, t)
        }
        t += 1500
      }
      assert.equal(p.progress.moves, room.tiles.length / 2)
    } else {
      for (let i = 0; i < room.config.count; i++) {
        room.command(p, attempt(room, p), t)
        t += 2000
      }
      if (mode === 5) {
        assert.equal(room.end, 0)
        room.command(p, { op: 'finish' }, t)
      }
      if (mode === 4) room.advance(room.end)
    }
    assert.equal(room.phase, 'result')
    assert.equal(room.results[0].wrong, 0)
  }
})
test('tie order for time, accuracy and memory', () => {
  const a = { right: 3, wrong: 0, last: 10, finish: 20, moves: 6 }
  assert(compare(a, { ...a, last: 5, wrong: 1 }, 1) < 0)
  assert(compare(a, { ...a, last: 11 }, 1) < 0)
  assert(compare(a, { ...a, finish: 19 }, 2) > 0)
  assert(compare(a, { ...a, moves: 7, finish: 14 }, 3) < 0)
  assert.equal(compare(a, { ...a }, 3), 0)
})

test('every spectator can leave results, last active seat cannot block new registrations', () => {
  const {
    room,
    players: [p],
  } = lobby(1)
  start(room)
  room.advance(room.end)
  room.remove(p)
  assert.equal(room.phase, 'lobby')
  const next = { ...p, id: 'next', progress: undefined, seat: false }
  room.seat(next)
  assert.equal(room.leader(), next)
})
test('review schedule, badges, streaks and once-only credits stay private per profile', () => {
  const target = join(mkdtempSync(join(tmpdir(), 'genius-stats-')), 'progress.cjs')
  buildSync({ entryPoints: ['genius/stats.ts'], outfile: target, bundle: true, platform: 'node' })
  const store = new Map(),
    awards = []
  globalThis.localStorage = { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) }
  globalThis.window = { dispatchEvent: (e) => awards.push(e.detail) }
  globalThis.document = { hidden: true, addEventListener: () => {} }
  const { read, record, mastered, review } = createRequire(import.meta.url)(target)
  const word = '1-apple'
  record('one', { id: 'mistake', word, ok: false })
  assert.equal(review(read('one'))[0].id, word)
  for (let i = 0; i < 10; i++) {
    const ev = { id: 'attempt' + i, ok: true, word, form: 'listen' }
    record('one', ev)
    record('one', ev)
    if (i === 0) assert(read('one').due[word] > Date.now())
  }
  for (let i = 0; i < 2; i++) {
    record('one', { id: 'completed', starLesson: 'fruit' })
    record('one', { id: 'round', result: { place: 1, right: 8, wrong: 0 }, rivals: 3, code: 'solo' })
  }
  const stats = read('one')
  assert.equal(stats.stars, 15)
  assert.equal(stats.wins, 1)
  assert.equal(stats.max, 10)
  assert.equal(mastered(stats).length, 1)
  assert.equal(review(stats).length, 0)
  assert(awards.length >= 5)
  assert.equal(awards.length, new Set(awards).size)
  assert.equal(read('two').stars, 0)
  for (let i = 0; i < 2; i++)
    record('one', {
      id: 'tournament',
      result: { place: 1, right: 8, wrong: 4, points: 17 },
      rivals: 0,
      code: 'cup',
    })
  record('one', {
    id: 'next-cup',
    result: { place: 1, right: 6, wrong: 6, points: 12 },
    rivals: 0,
    code: 'cup',
  })
  assert.equal(read('one').cupBest, 17)
  assert.equal(read('one').cupPlays, 2)
  assert.equal(read('one').stars, 15)
  assert.equal(read('two').cupBest, 0)
})
test('mistake in free training retries the same card and incurs no penalty', () => {
  const {
    room,
    players: [p],
  } = lobby(1)
  room.config.mode = 5
  start(room)
  const question = room.task(p)
  room.command(p, attempt(room, p, false), room.start + 1)
  assert(!p.progress.feedback.ok)
  assert.equal(p.progress.wrong, 0)
  room.advance(room.start + 2500)
  assert.equal(room.task(p), question)
  assert.equal(room.end, 0)
})

test('voice priority, replay, mute, Gulf greeting, name recordings and private fallback', async () => {
  const target = join(mkdtempSync(join(tmpdir(), 'genius-audio-')), 'sound.cjs')
  buildSync({ entryPoints: ['genius/audio.ts'], outfile: target, bundle: true, platform: 'node' })
  const paths = [],
    nodes = [],
    requests = [],
    heard = [],
    spoken = []
  const next = () => new Promise((r) => setImmediate(r))
  globalThis.localStorage = {}
  globalThis.document = { hidden: false, addEventListener() {} }
  globalThis.window = {
    speechSynthesis: {
      getVoices: () => [{ lang: 'ar-SA', localService: false }],
      speak(u) {
        spoken.push(u.text)
        u.onend?.()
      },
      cancel() {},
    },
  }
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text
    }
  }
  globalThis.AudioContext = class {
    state = 'running'
    decodeAudioData(key) {
      return key
    }
    createGain() {
      return { gain: {}, connect() {} }
    }
    createBufferSource() {
      return {
        connect() {
          return this
        },
        stop() {},
        playbackRate: {},
        start() {
          nodes.push(this)
          heard.push(this.buffer)
        },
      }
    }
  }
  globalThis.fetch = async (url) => {
    paths.push(url)
    const key = url.split('?')[0]
    requests.push(key)
    return { ok: true, arrayBuffer: () => key }
  }
  const audio = createRequire(import.meta.url)(target)
  audio.unlock()
  audio.call('أهلًا يا عبقري، مستعدّ للتحدّي؟')
  await next()
  assert(heard.includes('/lammah/g/ar/welcome.mp3'))
  audio.hush()
  for (const [name, ref] of [
    ['معجب', 'moajeb'],
    ['نايف', 'naif'],
    ['ريان', 'rayan'],
    ['نورة', 'noura'],
    ['سارة', 'sara'],
    ['ليان', 'layan'],
    ['سلمان', 'salman'],
    ['فارس', 'faris'],
    ['سمو', 'sumou'],
    ['سُـمُوّ ٢', 'sumou'],
    ['Somou', 'sumou'],
  ]) {
    for (const kind of ['win', 'up', 'nice', 'hey']) {
      audio.call('مبروك', name, kind)
      await next()
      assert.equal(heard.at(-1), '/lammah/g/ar/' + kind + '-' + ref + '.mp3')
    }
  }
  audio.hush()
  audio.call('أحسنت', 'بدر', 'nice')
  await next()
  assert.equal(heard.at(-1), '/lammah/g/ar/nice.mp3')
  nodes.at(-1).onended()
  await next()
  assert.equal(heard.at(-1), '/lammah/g/ar/name-badr.mp3')
  audio.hush()
  audio.call('مبروك', 'نديم', 'win')
  await next()
  assert.equal(heard.at(-1), '/lammah/g/ar/winner.mp3')
  assert(!spoken.includes('نديم'))
  assert(!requests.some((x) => x.includes('نديم')))
  window.speechSynthesis.getVoices = () => [{ lang: 'ar-SA', localService: true, name: 'Noura' }]
  audio.call('أحسنت', 'نديم', 'nice')
  await next()
  nodes.at(-1).onended()
  await next()
  assert.equal(spoken.at(-1), 'نديم')
  const riddle = { title: 'اختر الكلمة بالإنجليزية', stem: { text: 'I have eight arms and can squirt ink.' } }
  const voices = window.speechSynthesis.getVoices
  for (const localService of [false, true]) {
    window.speechSynthesis.getVoices = () => [{ lang: 'en-US', name: 'Samantha', localService }]
    audio.hush()
    audio.prompt(riddle)
    await next()
    assert.equal(heard.at(-1), '/lammah/g/ar/english.mp3')
    nodes.at(-1).onended()
    await next()
    assert.equal(spoken.includes(riddle.stem.text), localService)
    assert(!paths.some((url) => url.includes('octopus')))
  }
  window.speechSynthesis.getVoices = voices
  audio.hush()
  assert(!paths.some((x) => x.includes('نديم') || x.includes(encodeURIComponent('نديم'))))
  audio.count(3)
  await next()
  assert.equal(heard.at(-1), '/lammah/g/ar/count3.mp3')
  audio.hush()
  audio.count(0)
  audio.prompt({ title: 'اختر الصورة', voice: 'red', stem: { text: 'red' } }, false, true)
  await next()
  const launch = nodes.findLast((n) => n.buffer.endsWith('ar/go.mp3'))
  assert(launch)
  launch.onended()
  await next()
  assert.equal(heard.at(-1), '/lammah/g/ar/image.mp3')
  audio.hush()
  audio.respond({ ok: true, key: 'orange', streak: 1, name: 'ريان', praise: true })
  await next()
  assert(heard.includes('/lammah/g/sfx/hoot.mp3'))
  const praise = nodes.findLast((n) => n.buffer.includes('nice-rayan'))
  audio.prompt({ title: 'اختر الصورة', voice: 'blue', stem: { text: 'blue' } }, false, true)
  await next()
  assert.equal(heard.filter((x) => !x.includes('/sfx/')).at(-1), '/lammah/g/ar/nice-rayan.mp3')
  praise.onended()
  await next()
  assert.equal(heard.at(-1), '/lammah/g/ar/image.mp3')
  nodes.at(-1).onended()
  await next()
  assert.equal(heard.at(-1), '/lammah/g/en/blue.mp3')
  audio.respond({ ok: false, key: 'red', streak: 0, name: 'نايف', free: true })
  await next()
  assert.equal(heard.at(-1), '/lammah/g/en/red.mp3')
  nodes.at(-1).onended()
  await next()
  assert.match(heard.at(-1), /ar\/(next|retry)\.mp3$/)
  audio.respond({ ok: true, key: 'red', streak: 2, name: 'نايف', mastered: true })
  await next()
  assert.equal(heard.at(-1), '/lammah/g/ar/master.mp3')
  audio.prompt({ title: 'اسمع', voice: 'apple', stem: {} })
  audio.call('مبروك', 'ريان', 'win')
  await next()
  assert.equal(heard.at(-1), '/lammah/g/en/apple.mp3')
  audio.hush()
  audio.demo('نايف', 'win')
  await next()
  assert(heard.includes('/lammah/g/sfx/trophy.mp3'))
  assert(heard.includes('/lammah/g/ar/win-naif.mp3'))
  audio.respond({ ok: true, key: 'apple', name: 'نايف', streak: 2, lead: true })
  await next()
  assert.equal(heard.at(-1), '/lammah/g/ar/up-naif.mp3')
  audio.prompt({ title: 'اسمع واختر الصورة', voice: 'purple', stem: {} }, false, true)
  await next()
  assert.equal(heard.at(-1), '/lammah/g/en/purple.mp3')
  audio.hush()
  audio.prompt({ title: 'اختر العدد الصحيح', stem: { text: '15 plus 1 = ?' } })
  await next()
  assert.equal(heard.at(-1), '/lammah/g/ar/number.mp3')
  nodes.at(-1).onended()
  await next()
  assert.equal(heard.at(-1), '/lammah/g/en/fifteen.mp3')
  nodes.at(-1).onended()
  await next()
  assert.equal(heard.at(-1), '/lammah/g/phrases/plus.mp3')
  audio.replayAnswer('drink', 'He is drinking.')
  await next()
  assert.equal(heard.at(-1), '/lammah/g/phrases/act-drink.mp3')
  audio.teach('apple', true)
  await next()
  assert.equal(requests.filter((x) => x.endsWith('/apple.mp3')).length, 1)
  assert.equal(heard.filter((x) => x.endsWith('/apple.mp3')).length, 2)
  audio.change(0)
  audio.teach('orange')
  await next()
  assert(!requests.some((x) => x.endsWith('/orange.mp3')))
  audio.change(0)
  audio.teach('orange')
  await next()
  assert.equal(heard.at(-1), '/lammah/g/en/orange.mp3')
  audio.hush()
  // Saved state from the iPhone report: master on, speech off.
  audio.change(1)
  audio.change(3)
  const blue = { title: 'اسمع واختر الصورة', voice: 'dark-blue', stem: {} }
  audio.prompt(blue)
  await next()
  assert(!heard.some((x) => x.endsWith('dark-blue.mp3')))
  assert.equal(audio.playLabel('replay'), 'تشغيل النطق')
  const states = []
  const unsubscribe = audio.followVoice(() => states.push(audio.voiceActive()))
  assert.equal(audio.voiceActive(), false)
  audio.enableNarration()
  audio.prompt(blue)
  await next()
  assert.equal(heard.at(-1), '/lammah/g/en/dark-blue.mp3')
  assert.deepEqual(JSON.parse(localStorage.geniusSound), [false, true, true, false, true])
  audio.change(0)
  assert.deepEqual(states, [true, false])
  unsubscribe()
  const before = heard.length
  audio.prompt(blue)
  await next()
  assert.equal(heard.length, before)
  audio.replayWord('dark-blue')
  await next()
  assert.equal(heard.length, before + 1)
  assert(paths.every((url) => url.endsWith('?v=owl1')))
  audio.hush()
})

test('suspended audio context uses native clip inside tap and cancels on mute', async () => {
  const target = join(mkdtempSync(join(tmpdir(), 'genius-tap-')), 'sound.cjs')
  buildSync({ entryPoints: ['genius/audio.ts'], outfile: target, bundle: true, platform: 'node' })
  globalThis.localStorage = { geniusSound: '[false,false,true,false,false]' }
  globalThis.document = { hidden: false, addEventListener() {} }
  globalThis.window = {}
  globalThis.AudioContext = class {
    state = 'suspended'
    resume() {
      return Promise.resolve()
    }
  }
  const played = []
  globalThis.Audio = class {
    constructor(src) {
      this.src = src
    }
    play() {
      played.push(this.src)
      return Promise.resolve()
    }
    pause() {
      played.push('paused')
    }
  }
  const audio = createRequire(import.meta.url)(target)
  audio.replayWord('dark-blue')
  assert.deepEqual(played, ['/lammah/g/en/dark-blue.mp3?v=owl1'])
  audio.change(0)
  assert.equal(played.at(-1), 'paused')
})

// Three equal stages at all table sizes. No bonus for local mastery or submitted scores.
const cup = { mode: 6, cat: 29, count: 12, level: 0, seconds: 120 }
for (let n = 1; n <= 4; n++)
  test('Genius Cup progression, private cards, weighted score and replay at ' + n + ' seats', () => {
    const { room, players } = lobby(n === 4 ? 6 : n)
    room.solo = n === 1
    room.command(players[0], { op: 'settings', config: cup, adapt: true }, 20)
    assert.deepEqual(room.config, cup)
    assert.equal(room.adapt, false)
    for (const p of room.seats) p.ready = true
    start(room)
    assert.equal(room.end - room.start, 120000)
    const before = room.round
    const cards = new Set()
    for (let i = 0; i < 12; i++) {
      const t = room.start + 20 + i * 1900,
        stage = Math.floor(i / 4)
      room.advance(t)
      room.broadcast(t)
      const task = room.task(players[0])
      assert(!cards.has(task.word.say))
      cards.add(task.word.say)
      assert.equal(task.card.options.length, stage + 2)
      for (const spectator of players.slice(4)) {
        const seen = spectator.ws.last
        assert(!seen.card && !seen.feedback && !seen.token && !seen.upcoming)
        assert(seen.scores.every((r) => !r.splits))
        room.command(spectator, attempt(room, players[0]), t)
        assert(!spectator.progress)
      }
      for (const [k, p] of room.seats.entries()) {
        assert.deepEqual(p.ws.last.card, JSON.parse(JSON.stringify(task.card)))
        assert.equal(p.ws.last.level, stage)
        const ok = n === 1 || (k === 0 && i < 8) || (k === 1 && i >= 6) || (k === 2 && i === 2)
        const msg = { ...attempt(room, p, ok), points: 999, right: 999 }
        room.command(p, msg, t)
        room.command(p, msg, t)
        assert.equal(p.progress.index, i + 1)
        assert.equal(p.progress.feedback.earned, ok ? stage + 1 : 0)
      }
    }
    assert.equal(room.phase, 'result')
    const win = room.results[0]
    assert.deepEqual(win.splits, n === 1 ? [4, 4, 4] : [0, 2, 4])
    assert.equal(win.id, n === 1 ? 'p0' : 'p1')
    assert.equal(win.points, n === 1 ? 24 : 16)
    if (n > 1) assert.equal(room.results[1].points, 12)
    room.broadcast(room.end)
    for (const p of players) assert.deepEqual(p.ws.last.scores, room.results)
    room.command(players[0], { op: 'again' }, room.end + 20)
    assert.equal(room.phase, 'lobby')
    for (const p of room.seats) p.ready = true
    start(room, room.end + 30000)
    assert.notEqual(room.round, before)
    assert(room.seats.every((p) => !p.progress.points && p.progress.splits.every((s) => !s)))
  })
test('Genius Cup settings, exact deadline, weighted tie breakers', () => {
  const { room, players: p } = lobby(2)
  const settings = (config, member = p[0]) =>
    room.command(member, { op: 'settings', config: { ...cup, ...config } }, 10)
  settings({}, p[1])
  for (const patch of [{ seconds: 60 }, { count: 10 }, { level: 1 }, { cat: 8 }]) settings(patch)
  assert.notEqual(room.config.mode, 6)
  for (const seconds of [180, 120, 90]) {
    settings({ seconds })
    assert.equal(room.config.seconds, seconds)
  }
  p[1].ready = true
  start(room)
  assert.equal(room.end - room.start, 90000)
  for (const a of p) room.command(a, attempt(room, a), room.start + 2)
  room.command(p[0], attempt(room, p[0]), room.end)
  assert.equal(room.phase, 'result')
  assert(room.results.every((r) => r.place === 1 && r.points === 1))
  const score = { points: 10, right: 6, wrong: 1, finish: 100 }
  for (const patch of [{ points: 9, right: 7 }, { right: 5 }, { wrong: 2 }, { finish: 103 }, { finish: 0 }])
    assert(compare(score, { ...score, ...patch }, 6) < 0)
  assert.equal(compare(score, { ...score }, 6), 0)
})

test('rapid navigation never sends a late hello or reopens a discarded race channel', () => {
  const target = join(mkdtempSync(join(tmpdir(), 'genius-nav-')), 'nav.cjs')
  buildSync({ entryPoints: ['genius/connection.ts'], outfile: target, bundle: true, platform: 'node' })
  const { closeChannel } = createRequire(import.meta.url)(target)
  let closed = 0
  const stale = () => assert.fail('handler outlived the screen')
  const socket = {
    readyState: WebSocket.CONNECTING,
    onopen: stale,
    onmessage: stale,
    onclose: stale,
    close() {
      assert.equal(this.readyState, WebSocket.OPEN)
      this.readyState = WebSocket.CLOSING
      closed++
      this.onclose?.()
    },
  }
  closeChannel(socket)
  assert.equal(closed, 0)
  socket.readyState = WebSocket.OPEN
  socket.onopen()
  socket.onmessage?.()
  closeChannel(socket)
  assert.equal(closed, 1)
  closeChannel({ ...socket, readyState: WebSocket.OPEN })
  assert.equal(closed, 2)
})

function loadAdventure() {
  const target = join(mkdtempSync(join(tmpdir(), 'genius-hunt-')), 'adventure.cjs')
  buildSync({
    stdin: {
      contents: "export * from './genius/names';export * from './genius/daily'",
      resolveDir: process.cwd(),
    },
    outfile: target,
    bundle: true,
    platform: 'node',
  })
  return createRequire(import.meta.url)(target)
}
test('owl calls match exact names, Arabic vowel marks, compound names and common spellings', () => {
  const { bank, lookupName, reading, resolveName, validSpelling, vocalise, spellingParts } = loadAdventure()
  assert.equal(new Set(bank.map((v) => v.key)).size, 57)
  for (const row of bank) for (const alias of row.aliases) assert.equal(lookupName(alias)?.key, row.key)
  for (const name of ['سُمُوّ', 'سمــو', 'سمو ١٢', 'سمو القحطاني', 'SoMou', 'Sumou24'])
    assert.equal(lookupName(name)?.key, 'sumou')
  assert.equal(lookupName('عَبْد الرّحمن خالد')?.key, 'abdulrahman')
  assert.equal(lookupName('عبد الله')?.key, 'abdullah')
  assert.equal(lookupName('سمور'), undefined)
  assert.equal(lookupName('constructor'), undefined)
  assert.equal(lookupName('__proto__'), undefined)
  assert.equal(lookupName('سمو/../'), undefined)
  assert.equal(reading('باسل'), 'بَاسِل')
  assert.equal(reading('بَدر'), 'بَدر')
  assert.equal(resolveName('سمو', 'بدر').entry.key, 'badr')
  assert.equal(resolveName('سمو', 'سَمْو').entry, undefined)
  assert(!validSpelling('a//b'))
  assert(!validSpelling('ـ'))
  assert(!validSpelling('a'.repeat(33)))
  assert(validSpelling('سُمُوّ'))
  assert.equal(vocalise(spellingParts('سمو'), 0, 'ُ'), 'سُمو')
  assert.equal(vocalise(spellingParts('سُمو'), 0, 'َ'), 'سَمو')
  assert.equal(vocalise(spellingParts('سُمو'), 2, 'ّ'), 'سُموّ')
  assert.equal(vocalise(spellingParts('سُمُوّ'), 1, ''), 'سُموّ')
})
test('daily puzzles change at Riyadh midnight and every hint consumes one available copy of a letter', () => {
  const { dayKey, makeHunt, assist, bands } = loadAdventure()
  assert.equal(dayKey(Date.parse('2026-12-27T20:59:59Z')), '2026-12-27')
  assert.equal(dayKey(Date.parse('2026-12-27T21:00:00Z')), '2026-12-28')
  const set = (d, l) => makeHunt(dayKey(Date.UTC(2026, 11, 27 + d)), l)
  for (let l = 0; l < 4; l++) {
    assert.deepEqual(set(0, l), set(0, l))
    for (let d = 0; d < 366; d++) {
      const hunt = set(d, l)
      assert.equal(hunt.length, 5)
      assert.equal(new Set(hunt.map((h) => h.target)).size, 5)
      assert.equal(new Set(hunt.map((h) => h.word.cat)).size, 5)
      for (const { word, target, tiles } of hunt) {
        assert.equal(tiles.length, target.length + l)
        assert(target.length >= bands[l][0] && target.length <= bands[l][1])
        assert(word.art && word.say && word.meaning && word.example)
        assert(!tiles.join('').includes(target))
        let picks = []
        for (let j = 0; j < target.length; j++) picks = assist(tiles, target, picks, true)
        assert.equal(new Set(picks).size, target.length)
        assert.equal(picks.map((i) => tiles[i]).join(''), target)
      }
    }
  }
  assert.deepEqual(assist([...'PAELP'], 'APPLE', [1, 0, 2], false), [1, 0])
  assert.deepEqual(assist([...'PAELP'], 'APPLE', [1, 0, 2], true), [1, 0, 4])
})
test('daily keys and pronunciation stay on one profile and replay cannot pay twice', (t) => {
  const old = [globalThis.localStorage, globalThis.window, globalThis.document]
  const data = new Map()
  globalThis.localStorage = {
    getItem: (k) => data.get(k),
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  }
  globalThis.window = { dispatchEvent() {} }
  globalThis.document = { hidden: true, addEventListener() {} }
  t.after(() => {
    ;[globalThis.localStorage, globalThis.window, globalThis.document] = old
  })
  const { storeReading, getReading } = loadAdventure()
  assert(storeReading('سمو', 'سُمُوّ'))
  assert.equal(getReading('سمو'), 'سُمُوّ')
  assert.equal(getReading('نايف'), '')
  assert(!storeReading('سمو', '../../'))
  assert(storeReading('سمو', ''))
  assert.equal(getReading('سمو'), '')
  const target = join(mkdtempSync(join(tmpdir(), 'hunt-stats-')), 'stats.cjs')
  buildSync({ entryPoints: ['genius/stats.ts'], bundle: true, outfile: target, platform: 'node' })
  const { read, record } = createRequire(import.meta.url)(target)
  data.set('genius:a', JSON.stringify({ wins: 4, stars: 9, streak: 3 }))
  const key = (index, level = 0, day = '2026-12-27') =>
    record('a', { id: day + level + index, word: 'apple', treasure: { day, level, index } })
  assert.equal(key(2).stars, 9)
  for (let i = 0; i < 5; i++) key(i)
  assert.equal(read('a').chests, 1)
  assert.equal(read('a').stars, 14)
  assert.equal(read('a').streak, 3)
  assert.equal(read('a').wins, 4)
  assert.equal(read('b').chests, 0)
  for (let k = 0; k < 260; k++) record('a', { id: 'x' + k })
  assert.equal(key(4).chests, 1)
  assert.equal(key(0).stars, 14)
  assert.deepEqual(key(0, 1).keys, [5, 1, 0, 0])
  assert.deepEqual(key(0, 0, '2026-12-28').keys, [1, 0, 0, 0])
  assert.deepEqual(key(1).keys, [1, 0, 0, 0])
})

test('sentence captions keep the original English and use the correct Arabic word forms', () => {
  const target = join(mkdtempSync(join(tmpdir(), 'genius-examples-')), 'example.cjs')
  buildSync({
    stdin: {
      contents: "export * from './genius/Example';export {words} from './genius/catalog'",
      resolveDir: process.cwd(),
    },
    jsx: 'automatic',
    platform: 'node',
    bundle: true,
    outfile: target,
  })
  const { translation, Example, words } = createRequire(import.meta.url)(target)
  const text = (node) =>
    Array.isArray(node)
      ? node.map(text).join('')
      : typeof node === 'string'
        ? node
        : text(node.props.children)
  for (const w of words) {
    const [english, arabic] = Example({ word: w }).props.children
    assert.equal(text(english), w.example)
    assert.equal(text(arabic), translation(w))
  }
  for (const [id, caption] of [
    ['1-apple', 'أحبّ التفاح.'],
    ['5-elephant', 'أستطيع أن أرى فيلًا.'],
    ['12-uniform', 'أستطيع أن أرى زيًّا موحّدًا.'],
  ]) {
    assert.equal(translation(words.find((w) => w.id === id)), caption)
  }
})
