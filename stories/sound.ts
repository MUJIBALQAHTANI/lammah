import { verdict } from './core.ts'
import { lookupName, reading, getReading, validSpelling } from '../genius/names'
export const asset = '/lammah/stories/'
export const soundPrefs = JSON.parse(
  localStorage.storiesMixer || '{"voice":true,"music":true,"fx":true,"light":false}',
)
let lastMatch = -1,
  lastDifference = -1
let ctx: AudioContext | undefined,
  bed: GainNode,
  loop: AudioBufferSourceNode | undefined,
  talk: AudioBufferSourceNode | undefined,
  serial = 0,
  track = -1,
  publicAudio = true
const media = new Map<string, Promise<AudioBuffer | undefined>>()
export const errors = new Set<string>()
function load(name: string) {
  if (!ctx) return
  const url = name.startsWith('/') ? name : asset + name + '.mp3'
  if (!media.has(url))
    media.set(
      url,
      fetch(url, { cache: 'force-cache' })
        .then((r) => {
          if (!r.ok) throw Error()
          return r.arrayBuffer()
        })
        .then((b) => ctx!.decodeAudioData(b))
        .catch(() => {
          errors.add(url)
          return undefined
        }),
    )
  return media.get(url)
}
export function unlock() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    bed = ctx.createGain()
    bed.connect(ctx.destination)
    bed.gain.value = 0.12
    for (const f of ['f0', 'v0', 'f3', 'f6', 'm0']) void load(f)
  }
  void ctx.resume()
  window.speechSynthesis?.getVoices()
}
function duck(v: boolean) {
  if (ctx) bed.gain.setTargetAtTime(v ? 0.018 : 0.135, ctx.currentTime, 0.07)
}
function stop() {
  serial++
  talk?.stop()
  talk = undefined
  window.speechSynthesis?.cancel()
  duck(false)
}
export function config(key: string) {
  soundPrefs[key] = !soundPrefs[key]
  localStorage.storiesMixer = JSON.stringify(soundPrefs)
  if (!soundPrefs.voice) stop()
  if (key === 'music') {
    const t = track
    track = -1
    music(t)
  }
}
export async function music(n: number) {
  if (track === n || !ctx) return
  track = n
  loop?.stop()
  loop = undefined
  if (!publicAudio || !soundPrefs.music || n < 0) return
  const buf = await load('m' + n)
  if (!buf || track !== n || !publicAudio || !soundPrefs.music) return
  loop = ctx.createBufferSource()
  loop.buffer = buf
  loop.loop = true
  loop.connect(bed)
  loop.start()
}
export async function fx(n: number, privateButton = false) {
  if (!ctx || !soundPrefs.fx || (!privateButton && !publicAudio)) return
  const buf = await load('f' + n)
  if (!buf) return
  const src = ctx.createBufferSource(),
    g = ctx.createGain()
  g.gain.value = 0.32
  src.buffer = buf
  src.connect(g).connect(ctx.destination)
  src.start()
}
export function localVoice(text: string, force = false, done?: () => void) {
  if (!soundPrefs.voice || (!force && !publicAudio)) return
  stop()
  const synth = window.speechSynthesis,
    voice = synth?.getVoices().find((v) => v.localService && v.lang.startsWith('ar'))
  if (!voice) {
    errors.add('local-ar')
    done?.()
    return
  }
  const key = serial,
    u = new SpeechSynthesisUtterance(text)
  u.voice = voice
  u.lang = voice.lang
  u.rate = 1.02
  duck(true)
  u.onend = u.onerror = () => {
    if (serial === key) {
      duck(false)
      done?.()
    }
  }
  synth.speak(u)
}
export async function line(name: number | string, force = false, done?: () => void) {
  if (!ctx || !soundPrefs.voice || (!force && !publicAudio)) return
  stop()
  const k = serial,
    b = await load(typeof name === 'number' ? 'v' + name : name)
  if (k !== serial) return
  if (!b) {
    done?.()
    return
  }
  talk = ctx.createBufferSource()
  talk.buffer = b
  talk.connect(ctx.destination)
  duck(true)
  talk.onended = () => {
    if (k === serial) {
      talk = undefined
      duck(false)
      done?.()
    }
  }
  talk.start()
}
export function nameCall(n: string, hint = getReading(n), force = false) {
  const entry = lookupName(n),
    t = validSpelling(hint) ? hint : reading(n)
  if (!hint && entry && (!entry.full || entry.key === 'sumou'))
    void line('/lammah/g/ar/name-' + entry.key + '.mp3', force)
  else if (!hint && entry?.full) void line('/lammah/g/ar/hey-' + entry.key + '.mp3', force)
  else if (validSpelling(t)) localVoice(t, force)
}
export function screenSound(enabled: boolean) {
  if (enabled !== publicAudio) {
    stop()
    publicAudio = enabled
    track = -1
    loop?.stop()
    loop = undefined
  }
}
export function direct(s: any) {
  if (!s) {
    stop()
    screenSound(true)
    void music(0)
    return
  }
  screenSound(!s.cfg.local || s.screen === s.id)
  const phase = s.phase
  const m: any = {
    lobby: 1,
    plan: 3,
    ask: 4,
    reveal: s.history?.at(-1)?.status === 'CONTRADICTION' ? 5 : 4,
    defend: 6,
    vote: 8,
    jury: 8,
    end: 10,
  }
  music(m[phase])
  stop()
  if (phase === 'plan') {
    lastMatch = -1
    lastDifference = -1
    music(2)
    fx(1)
    line(3, false, () => localVoice(s.case.story))
    void load('v4')
    void load('m4')
    const k = serial
    setTimeout(() => {
      if (serial === k || track === 2) music(3)
    }, 3500)
  }
  if (phase === 'ask') {
    fx(s.q.kind === 'open' ? 5 : 6)
    const say = () => localVoice((s.history.length===2?'يا '+reading(s.members.find((p:any)=>p.id===s.pair[0]).name)+'، ':'')+s.q.text)
    if (!s.history.length && s.cfg.seconds >= 10) line(4, false, say)
    else say()
    for (const n of ['v1', 'v2', 'f7', 'f3', 'f8']) void load(n)
  }
  if (phase === 'reveal') {
    const k = serial,
      status = s.history.at(-1).status
    fx(2)
    setTimeout(() => {
      if (k !== serial) return
      fx(status === 'MATCH' ? 7 : 3)
      if(s.cfg.mode===6){localVoice(status==='CONTRADICTION'?'لحظة، هنا فيه تعارض':status==='MATCH'?'التوقيت متسق':'نحتفظ بالجواب للمناقشة');return}
      if (status === 'MATCH') {
        if (lastMatch < 0 || s.history.length - lastMatch >= 4) {
          lastMatch = s.history.length
          line(2)
        } else
          localVoice(
            ['قول واحد، نكمّل.', 'متفقين على هالتفصيلة.', 'تطابق، وباقي نشوف الأدلة.'][s.history.length % 3],
          )
      } else if (status === 'CONTRADICTION') {
        if (lastDifference < 0 || s.history.length - lastDifference >= 4) {
          lastDifference = s.history.length
          line(1)
        } else
          localVoice(
            ['عندنا روايتين، وش التفسير؟', 'الجوابين مختلفين. نرجع لهم بعد شوي.', 'نسجّلها في المحضر.'][
              s.history.length % 3
            ],
          )
      }
    }, 760)
  }
  if (phase === 'defend') {
    fx(4)
    localVoice('الحين نسمع الدفاع. وش تفسيركم؟')
  }
  if (phase === 'vote') line(5)
  if (phase === 'jury') {
    fx(0)
    const names = s.pair.map((id: string) => s.members.find((p: any) => p.id === id).name)
    localVoice(s.cfg.mode===7?(s.decision===0?'كفو عليكم، غلبتوني':'راجعوا أقوالكم، باقي لكم شوي'):'حكم المجلس. ' + verdict(s.decision, names))
    void load('m10')
    void load('m9')
  }
  if (phase === 'end') {
    music(9)
    fx(11)
    const names = s.pair.map((id: string) => s.members.find((p: any) => p.id === id).name)
    localVoice(s.remark + ' والحقيقة. ' + verdict(s.final.truth, names) + '. ' + s.why[0])
    setTimeout(() => {
      if (track === 9) music(10)
    }, 6500)
  }
}
