import { randomUUID } from 'node:crypto'
import type { WebSocket } from 'ws'
import { type Config, defaults, deck, mix, visual, type Task, type Tile } from './genius/questions'
import { words, byCat } from './genius/catalog'
import { CUP, cupConfig, cupSize, cupTimes, stageAt } from './genius/challenges'

type Member = {
  id: string
  name: string
  pic: number
  ws?: WebSocket
  until: number
  room: Race
  seat: boolean
  ready: boolean
  loaded: boolean
  suggest?: number
  solo: boolean
  progress?: Run
}
type Run = {
  right: number
  points: number
  splits: number[]
  wrong: number
  streak: number
  best: number
  index: number
  token: string
  lock: number
  last: number
  finish: number
  feedback?: any
  open: number[]
  pairs: number[]
  moves: number
  level: number
  draw?: () => Task
  task?: Task
  hints?: string[]
  block?: number
}
const peers = new Map<string, Member>(),
  sessions = new WeakMap<WebSocket, Member>()
export function compare(a: any, b: any, mode: number) {
  if (mode === CUP)
    return (
      b.points - a.points ||
      b.right - a.right ||
      a.wrong - b.wrong ||
      (a.finish || Infinity) - (b.finish || Infinity) ||
      0
    )
  if (mode === 3)
    return (
      Number(!a.finish) - Number(!b.finish) ||
      (a.finish ? a.moves - b.moves : b.right - a.right) ||
      a.moves - b.moves ||
      a.finish - b.finish
    )
  if (mode === 2) return b.right - a.right || (a.finish || Infinity) - (b.finish || Infinity) || 0
  return b.right - a.right || a.wrong - b.wrong || a.last - b.last
}
const valid = (c: Config) =>
  c?.mode === CUP
    ? c.level === 0 && c.cat === 29 && c.count === cupSize && cupTimes.includes(c.seconds)
    : c &&
      Number.isInteger(c.cat) &&
      c.cat >= 0 &&
      c.cat < 30 &&
      [0, 1, 2, 3, 4, 5].includes(c.mode) &&
      [0, 1, 2, 3].includes(c.level) &&
      [30, 60, 90, 120].includes(c.seconds) &&
      [5, 10, 15, 20].includes(c.count)
const publicId = (p: Member) => ({ id: p.id, name: p.name, pic: p.pic })
const deliver = (w: WebSocket | undefined, data: any) => {
  if (w?.readyState === 1 && w.bufferedAmount < 100000) w.send(JSON.stringify(data))
}
export class Race {
  members: Member[] = []
  queue: Member[] = []
  seats: Member[] = []
  phase = 'lobby'
  config = { ...defaults }
  round = ''
  start = 0
  end = 0
  due = 0
  changed = 0
  lastBroadcast = 0
  adapt = false
  warmup: string[] = []
  questions: Task[] = []
  next = deck(defaults)
  tiles: { tile: Tile; id: string }[] = []
  results: any[] = []
  constructor(public solo = false) {}
  leader() {
    return this.seats.find((p) => p.ws)
  }
  active() {
    return this.phase === 'play' || this.phase === 'count' || this.phase === 'load'
  }
  remove(p: Member) {
    this.members = this.members.filter((m) => m !== p)
    this.drop(p)
  }
  drop(p: Member) {
    p.seat = p.ready = false
    this.seats = this.seats.filter((m) => m !== p)
    this.queue = this.queue.filter((m) => m !== p)
    if (!this.seats.length && (this.active() || this.phase === 'result')) {
      this.phase = 'lobby'
      this.end = 0
      this.results = []
      this.round = ''
    }
    if (this.phase === 'lobby') this.fill()
  }
  fill() {
    while (this.seats.length < 4 && this.queue.length) {
      const p = this.queue.shift()!
      if (p.ws) this.seat(p)
    }
  }
  seat(p: Member) {
    if (p.seat) return
    if (this.phase === 'lobby' && this.seats.length < 4) {
      p.seat = true
      p.ready = false
      this.seats.push(p)
      this.queue = this.queue.filter((q) => q !== p)
    } else if (!this.queue.includes(p)) {
      if (!this.queue.length) this.changed = Date.now()
      this.queue.push(p)
    }
  }
  reset() {
    this.phase = 'lobby'
    this.end = 0
    const take = Math.max(0, Math.min(4, this.queue.filter((p) => p.ws).length) + this.seats.length - 4)
    for (const p of this.seats.splice(0, take)) p.seat = false
    this.fill()
    for (const p of this.members) {
      p.ready = false
      p.progress = undefined
    }
  }
  begin(t: number) {
    this.phase = 'load'
    this.round = randomUUID()
    this.due = t + 12000
    this.start = this.end = 0
    this.results = []
    this.next = deck(this.config)
    this.questions = []
    const c = this.config
    if (c.mode !== 3 && !this.adapt)
      this.questions = Array.from({ length: c.mode === CUP ? cupSize : 5 }, () => this.next())
    const sounds = this.questions.slice(0, 5).flatMap((q) => (q.card.voice ? [q.card.voice] : []))
    this.warmup = sounds.length
      ? mix([
          ...new Set([
            ...sounds,
            ...mix(words)
              .slice(0, 14)
              .map((w) => w.say),
          ]),
        ])
      : []
    if (c.mode === 3) {
      const pool = byCat[c.cat].length ? byCat[c.cat] : visual.filter((w) => w.level <= c.level + 1)
      this.tiles = mix(
        mix(pool)
          .slice(0, 3 + c.level)
          .flatMap((w) => [
            { id: w.id, tile: { text: w.en } },
            { id: w.id, tile: c.cat === 26 ? { art: w.art } : { text: w.ar } },
          ]),
      )
    }
    for (const p of this.seats) {
      p.loaded = false
      p.progress = {
        right: 0,
        points: 0,
        splits: [0, 0, 0],
        wrong: 0,
        streak: 0,
        best: 0,
        index: 0,
        token: randomUUID(),
        lock: 0,
        last: 0,
        finish: 0,
        open: [],
        pairs: [],
        moves: 0,
        level: c.level,
      }
    }
  }
  task(p: Member) {
    const r = p.progress!
    if (this.adapt) {
      r.draw ??= deck({ ...this.config, level: r.level })
      return (r.task ??= r.draw())
    }
    return (this.questions[r.index] ??= this.next())
  }
  finish(t: number) {
    this.phase = 'result'
    this.due = t + 14000
    this.end = t
    this.results = this.ranking(t)
  }
  ranking(t: number) {
    const c = this.config,
      rows = this.seats
        .map((p) => {
          const r = p.progress!
          return {
            ...publicId(p),
            right: r.right,
            ...(c.mode === CUP
              ? {
                  points: r.points,
                  stage: stageAt(r.index),
                  ...(this.phase === 'result' ? { splits: r.splits } : {}),
                }
              : {}),
            wrong: r.wrong,
            best: r.best,
            last: r.last,
            finish: r.finish,
            moves: r.moves,
            ms: (r.finish || t) - this.start,
            accuracy: Math.round((100 * r.right) / (c.mode === 2 ? c.count : r.right + r.wrong || 1)),
            place: 0,
          }
        })
        .sort((a, b) => compare(a, b, c.mode))
    rows.forEach((a, i) => (a.place = i && compare(rows[i - 1], a, c.mode) === 0 ? rows[i - 1].place : i + 1))
    return rows
  }
  advance(t: number) {
    if (this.phase === 'load' && (this.seats.every((p) => p.loaded) || t >= this.due)) {
      if (this.seats.some((p) => !p.loaded)) {
        this.phase = 'lobby'
        for (const p of this.seats) if (!p.loaded) p.ready = false
        for (const m of this.members)
          deliver(m.ws, { notice: 'انتهت مهلة التجهيز، تأكدوا من الاتصال والاستعداد' })
      } else {
        this.phase = 'count'
        this.start = t + 3200
        this.end = this.config.mode === 5 ? 0 : this.start + this.config.seconds * 1000
      }
    }
    if (this.phase === 'count' && t >= this.start) this.phase = 'play'
    if (this.phase === 'play' && this.end && t >= this.end) this.finish(this.end)
    if (this.phase === 'play') {
      for (const p of this.seats) {
        const r = p.progress!
        if (r.lock && t >= r.lock) {
          r.open = []
          r.feedback = undefined
          r.lock = 0
        }
      }
      if (this.seats.every((p) => p.progress?.finish)) this.finish(t)
    }
    if (this.phase === 'result' && t >= this.due && (this.queue.length || !this.seats.length)) this.reset()
    if (this.phase === 'lobby' && this.queue.length && t - this.changed > 90000) {
      this.changed = t
      this.reset()
    }
    if (!this.queue.length) this.changed = t
  }
  answer(p: Member, b: any, t: number) {
    const r = p.progress!,
      c = this.config
    if (
      this.phase !== 'play' ||
      !p.seat ||
      !r ||
      r.lock ||
      r.finish ||
      this.round !== b.round ||
      r.token !== b.token
    )
      return
    if (c.mode === 3) {
      const i = b.flip
      if (!Number.isInteger(i) || !this.tiles[i] || r.open.includes(i) || r.pairs.includes(i)) return
      r.open.push(i)
      r.token = randomUUID()
      if (r.open.length === 1) return
      r.moves++
      const ok = this.tiles[r.open[0]].id === this.tiles[i].id
      if (ok) r.pairs.push(...r.open)
      r.feedback = { ok, id: randomUUID(), word: ok ? this.tiles[i].id : undefined }
    } else {
      const task = this.task(p)
      if (
        !Array.isArray(b.pick) ||
        b.pick.length !== task.key.length ||
        !b.pick.every((v: number) => Number.isInteger(v) && v >= 0 && v < task.card.options.length) ||
        new Set(b.pick).size !== b.pick.length
      )
        return
      const ok = task.key.every((k, i) => k === b.pick[i])
      r.feedback = {
        ok,
        id: randomUUID(),
        key: task.key,
        word: task.word.id,
        form: task.form,
        explain: task.explain,
        pick: b.pick,
        card: task.card,
      }
      if (c.mode === CUP) {
        const stage = stageAt(r.index)
        r.feedback.earned = ok ? stage + 1 : 0
        if (ok) {
          r.points += stage + 1
          r.splits[stage]++
        }
        r.level = stageAt(r.index + 1)
      }
      if (c.mode !== 5 || ok) {
        r.index++
        r.task = undefined
      }
      r.token = randomUUID()
    }
    if (r.feedback.ok) {
      r.right++
      r.best = Math.max(r.best, ++r.streak)
      r.last = t
    } else if (c.mode !== 5) {
      r.wrong++
      r.streak = 0
    }
    if (this.adapt && c.mode !== 3 && c.mode !== 5) {
      const level = Math.max(0, Math.min(3, r.level + (!r.feedback.ok ? -1 : r.streak % 4 === 0 ? 1 : 0)))
      if (level !== r.level) {
        r.level = level
        r.draw = undefined
      }
    }
    r.lock = t + (c.mode === 3 ? 790 : r.feedback.ok ? 850 : 1650)
    if (
      (c.mode === 0 && r.right >= c.count) ||
      ([2, CUP].includes(c.mode) && r.index >= c.count) ||
      (c.mode === 3 && r.pairs.length === this.tiles.length)
    )
      r.finish = t
    if ((c.mode === 0 && r.finish) || this.seats.every((m) => m.progress?.finish)) this.finish(t)
  }
  command(p: Member, b: any, t: number) {
    this.advance(t)
    const captain = p === this.leader()
    if (b.op === 'answer') {
      this.answer(p, b, t)
      return
    }
    if (b.op === 'loaded' && p.seat && this.phase === 'load' && b.round === this.round) p.loaded = true
    if (b.op === 'seat' && !p.seat) this.seat(p)
    if (b.op === 'watch' && (!p.seat || !this.active())) this.drop(p)
    if (b.op === 'again' && captain && this.phase === 'result') this.reset()
    if (b.op === 'finish' && captain && this.config.mode === 5 && this.phase === 'play') this.finish(t)
    if (this.phase !== 'lobby') return
    if (b.op === 'suggest' && p.seat && Number.isInteger(b.cat) && b.cat >= 0 && b.cat < 30) p.suggest = b.cat
    if (b.op === 'ready' && p.seat) p.ready = !!b.value
    if (!captain) return
    if (b.op === 'settings' && valid(b.config)) {
      const { mode, cat, level, count, seconds } = b.config
      this.config = {
        mode: cat === 26 ? 3 : mode,
        cat,
        level,
        count: mode === 2 && count === 5 ? 10 : count,
        seconds,
      }
      this.adapt = mode !== CUP && this.solo && b.adapt === true
      for (const m of this.seats) m.ready = false
    }
    if (b.op === 'start' && this.seats.every((m) => m.ws && (m === p || m.ready))) this.begin(t)
  }
  broadcast(t: number) {
    this.lastBroadcast = t
    const active = this.phase === 'play',
      result = this.phase === 'result'
    const data = {
      cupAvailable: true,
      solo: this.solo,
      adapt: this.adapt,
      phase: this.phase,
      now: t,
      start: this.start,
      end: this.end,
      due: this.due,
      round: this.round,
      leader: this.leader()?.id,
      config: this.config,
      seats: this.seats.map((m) => ({
        ...publicId(m),
        online: !!m.ws,
        ready: m.ready,
        suggest: m.suggest,
        loaded: m.loaded,
      })),
      watching: this.members.filter((m) => !m.seat && m.ws).length,
      scores: result ? this.results : active ? this.ranking(t) : [],
      waiting: this.queue.length,
    }
    for (const m of this.members) {
      if (!m.ws) continue
      const r = m.seat ? m.progress : undefined
      let card, token, feedback
      if (r && (active || result)) {
        feedback = r.feedback
        if (active) {
          if (!r.lock && !r.finish) token = r.token
          if (this.config.mode === 3)
            card = {
              kind: 'memory',
              title: 'اقلب بطاقتين متطابقتين',
              stem: {},
              options: this.tiles.map((item, i) =>
                r.pairs.includes(i) || r.open.includes(i) ? item.tile : {},
              ),
              pairs: r.pairs,
            }
          else card = feedback?.card || (!r.finish ? this.task(m).card : undefined)
        }
      }
      // The warmup contains a shuffled pool of audio references, not cards, order or solutions.
      const warmup = m.seat && this.phase === 'load' ? this.warmup : undefined
      // Prefetch in unordered batches padded with unrelated clips. Never send the task, answer or order.
      let upcoming: string[] | undefined
      if (r && active && !this.adapt && this.config.mode !== 3 && r.index >= 2) {
        const block = Math.floor((r.index - 2) / 4)
        if (block !== r.block) {
          r.block = block
          const pool: string[] = []
          for (let i = 5 + block * 4; i < 9 + block * 4; i++) {
            if (this.config.mode === CUP && i >= cupSize) break
            const task = (this.questions[i] ??= this.next())
            if (task.card.voice) pool.push(task.card.voice)
          }
          r.hints = pool.length
            ? mix([
                ...new Set([
                  ...pool,
                  ...mix(words)
                    .slice(0, 5)
                    .map((w) => w.say),
                ]),
              ])
            : []
        }
        upcoming = r.hints
      }
      deliver(m.ws, {
        ...data,
        warmup,
        upcoming,
        me: m.id,
        queue: this.queue.indexOf(m) + 1,
        level: r && this.config.mode === CUP ? stageAt(r.index - (r.feedback ? 1 : 0)) : r?.level,
        card,
        token,
        feedback,
        finished: !!r?.finish,
      })
    }
  }
}
const hall = new Race()
const visitors = new Set<WebSocket>()
function census() {
  const players = hall.seats.filter((p) => p.ws).length,
    watchers = hall.members.filter((p) => !p.seat && p.ws).length
  for (const ws of visitors)
    deliver(ws, {
      presence: {
        cupAvailable: true,
        players,
        watchers,
        total:
          visitors.size +
          watchers +
          players +
          Array.from(peers.values()).filter((p) => p.room.solo && p.ws).length,
      },
    })
}
setInterval(census, 3500).unref()
function move(p: Member, room: Race, seat: boolean) {
  const old = p.room
  if (old !== room) {
    old.remove(p)
    p.room = room
    room.members.push(p)
    p.progress = undefined
    p.suggest = undefined
    old.broadcast(Date.now())
  }
  if (seat) room.seat(p)
}
function release(id: string, p: Member) {
  peers.delete(id)
  p.room.remove(p)
  p.room.broadcast(Date.now())
}
export function genius(ws: WebSocket, b: any) {
  const t = Date.now()
  let p = sessions.get(ws)
  if (!p) {
    if (b.op === 'presence') {
      if (!visitors.has(ws)) {
        visitors.add(ws)
        ws.once('close', () => visitors.delete(ws))
      }
      census()
      return
    }
    visitors.delete(ws)
    if (b.op !== 'hello' || typeof b.secret !== 'string' || !/^[a-f0-9-]{36}$/.test(b.secret)) return
    const name = typeof b.name === 'string' ? b.name.trim().replace(/ +/g, ' ') : ''
    if (
      !/^[\p{L}\p{M}\p{N} ]{1,14}$/u.test(name) ||
      !/[\p{L}]/u.test(name) ||
      /كسام|زبالة|حمار|كلب|غبي|شرموط|قحبة|حقير|fuck|shit|bitch|idiot/i.test(
        name.normalize('NFKD').replace(/[\p{M}ـ ]/gu, ''),
      )
    )
      return deliver(ws, { notice: 'اختر اسمًا لطيفًا من ١ إلى ١٤ حرفًا' })
    p = peers.get(b.secret)
    if (p?.ws && p.ws.readyState === 1 && !b.resume) return deliver(ws, { duplicate: true })
    if (!p) {
      p = {
        id: randomUUID(),
        name,
        pic: Number.isInteger(b.pic) && b.pic >= 0 && b.pic < 16 ? b.pic : 4,
        until: 0,
        room: hall,
        ready: false,
        loaded: false,
        seat: false,
        solo: false,
      }
      peers.set(b.secret, p)
      hall.members.push(p)
    }
    const member = p
    if (p.ws && p.ws !== ws) {
      deliver(p.ws, { duplicate: true })
      p.ws.close()
    }
    sessions.set(ws, p)
    p.ws = ws
    ws.once('close', () => {
      if (member.ws !== ws) return
      member.ws = undefined
      member.until = Date.now() + 20000
      member.room.broadcast(Date.now())
    })
    if (!p.seat) {
      p.name = name
      p.pic = Number.isInteger(b.pic) && b.pic >= 0 && b.pic < 16 ? b.pic : 4
    }
    const newSolo = b.join === 'solo' && !p.seat && p.room === hall
    if (newSolo) move(p, new Race(true), true)
    if (b.join === 'seat' && !p.seat && p.room === hall && !b.resume) {
      const first = !hall.seats.length && hall.phase === 'lobby'
      hall.seat(p)
      if (first && valid(b.config))
        hall.config =
          b.config.mode === CUP
            ? { ...cupConfig, seconds: b.config.seconds }
            : { ...defaults, level: b.config.level }
    }
    if (
      b.join === 'seat' &&
      b.resume &&
      !p.seat &&
      !p.progress &&
      hall.phase === 'lobby' &&
      !hall.queue.includes(p)
    )
      hall.seat(p)
    if (newSolo && valid(b.config)) p.room.command(p, { op: 'settings', config: b.config, adapt: b.adapt }, t)
  } else if (p.ws !== ws) return
  else if (b.op === 'leave') {
    release([...peers].find(([, m]) => m === p)?.[0] || '', p)
    sessions.delete(ws)
    ws.close()
    return
  } else p.room.command(p, b, t)
  p.room.advance(t)
  p.room.broadcast(t)
}
setInterval(() => {
  const now = Date.now()
  for (const [key, p] of peers) if (!p.ws && p.until < now) release(key, p)
  for (const room of new Set([...peers.values()].map((p) => p.room))) {
    const before = room.phase,
      locked = room.seats.some((p) => p.progress?.lock && p.progress.lock <= now)
    room.advance(now)
    if (
      room.phase !== before ||
      (locked && before === 'play') ||
      now - room.lastBroadcast >= (room.active() ? 850 : 5000)
    )
      room.broadcast(now)
  }
}, 60).unref()
