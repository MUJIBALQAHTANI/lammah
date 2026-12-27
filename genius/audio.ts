import { resolveName, type Cheer } from './names'
import { words, byCat } from './catalog'
import { guides, phrases } from './voicePack'
// Persisted force-cache entries on older iPhones use the previous unversioned URLs.
const asset = (file: string) => '/lammah/' + file + (file.startsWith('g/') ? '?v=owl1' : '')
function localVoice(en: boolean) {
  const available =
    synth?.getVoices?.().filter((v) => v.localService && v.lang.toLowerCase().startsWith(en ? 'en' : 'ar')) ??
    []
  if (typeof SpeechSynthesisUtterance === 'undefined') return
  const regional = available.filter(
    (v) => v.lang.toLowerCase().replace('_', '-') === (en ? 'en-us' : 'ar-sa'),
  )
  const options = regional.length ? regional : available
  return options.find((v) => /Noura|Laila|Mariam|Sara|Samantha|Ava|Zira|Hoda/i.test(v.name)) ?? options[0]
}

export const channels = ['كتم الجميع', 'النطق التعليمي', 'تشجيع البومة', 'المؤثرات', 'الخلفية']
export const prefs: boolean[] = JSON.parse(localStorage.geniusSound || '[false,true,true,true,true]')
const cache = new Map<string, Promise<AudioBuffer | undefined>>()
let ctx: AudioContext | undefined,
  active: AudioBufferSourceNode | undefined,
  voiceGain: GainNode | undefined,
  media: HTMLAudioElement | undefined,
  music: AudioBufferSourceNode | undefined,
  level: GainNode | undefined
let priority = 0,
  sequence = 0,
  talking = false,
  playing = false
const synth = window.speechSynthesis
synth?.getVoices?.()
const allowed = (i: number) => !prefs[0] && prefs[i] && !document.hidden
export function unlock() {
  try {
    if (!ctx || ctx.state === 'closed') ctx = new AudioContext()
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  } catch {}
}
function get(file: string) {
  if (!ctx) return
  if (!cache.has(file)) {
    if (cache.size > 90) cache.delete(cache.keys().next().value!)
    cache.set(
      file,
      fetch(asset(file), { cache: 'force-cache' })
        .then((r) => {
          if (!r.ok) throw Error()
          return r.arrayBuffer()
        })
        .then((a) => ctx!.decodeAudioData(a))
        .catch(() => {
          cache.delete(file)
          return undefined
        }),
    )
  }
  return cache.get(file)
}
// Only animate the waveform while the educational voice is playing.
let narrating = false
const listeners = new Set<() => void>()
export const voiceActive = () => narrating
export function followVoice(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
function showVoice(value: boolean) {
  if (narrating === value) return
  narrating = value
  listeners.forEach((fn) => fn())
}
function duck(speaking: boolean) {
  if (!level || !ctx) return
  const gain = level.gain
  const t = ctx.currentTime
  gain.cancelScheduledValues(t)
  gain.setTargetAtTime(speaking ? 0.012 : 0.065, t, speaking ? 0.025 : 0.12)
}
export function hush() {
  pendingPrompt = undefined
  showVoice(false)
  sequence++
  priority = 0
  if (talking) synth?.cancel()
  talking = false
  if (media) {
    media.onended = media.onerror = null
    media.pause()
    media = undefined
  }
  // A short fade avoids a click when a child rapidly changes cards.
  if (active && ctx && voiceGain && ctx.state === 'running' && voiceGain.gain.setTargetAtTime) {
    voiceGain.gain.setTargetAtTime(0, ctx.currentTime, 0.003)
    active.stop(ctx.currentTime + 0.015)
  } else active?.stop()
  active = undefined
  voiceGain = undefined
  duck(false)
}
export async function theme(on: boolean) {
  playing = on
  if (!on || !allowed(4)) {
    music?.stop()
    music = undefined
    return
  }
  if (!ctx || music) return
  const b = await get('fx/arena-pulse.mp3')
  if (!b || !playing || !allowed(4) || music) return
  music = ctx.createBufferSource()
  level = ctx.createGain()
  level.gain.value = priority ? 0.012 : 0.065
  music.buffer = b
  music.loop = true
  music.playbackRate.value = 0.85
  music.connect(level).connect(ctx.destination)
  music.start()
}
function saveSound() {
  try {
    localStorage.geniusSound = JSON.stringify(prefs)
  } catch {}
  window.dispatchEvent?.(new Event('geniusSound'))
}
export function change(i: number) {
  prefs[i] = !prefs[i]
  saveSound()
  hush()
  if (!allowed(3)) for (const node of sources) node.stop()
  void theme(playing)
}
export const narrationOff = () => prefs[0] || !prefs[1]
export function playLabel(normal: string) {
  return prefs[0] ? 'إلغاء الكتم وسماع النطق' : !prefs[1] ? 'تشغيل النطق' : normal
}
// Only an explicit listen action may turn speech back on. Automatic prompts respect saved settings.
export function enableNarration() {
  unlock()
  if (!narrationOff()) return
  prefs[0] = false
  prefs[1] = true
  saveSound()
  void theme(playing)
}
export function replayWord(key: string, slow = false, example = false) {
  enableNarration()
  teach(key, slow, example)
}
const sources = new Set<AudioBufferSourceNode>()
const effect: Record<string, string> = {
  bell: 'hoot',
  pick: 'flap',
  launch: 'flap',
  win: 'trophy',
  soft: 'soft',
  award: 'award',
}
let lastAward = -Infinity,
  lastWin = -Infinity
export async function fx(name = 'pick') {
  if (!ctx || !allowed(3)) return
  const started = performance.now()
  // One sound for a group of achievements. A trophy takes precedence on the results screen.
  if (name === 'win') lastWin = started
  if (name === 'award') {
    if (started - Math.max(lastAward, lastWin) < 1100) return
    lastAward = started
  }
  if (name === 'bell' && started - lastAward < 350) return
  const b = await get(effect[name] ? 'g/sfx/' + effect[name] + '.mp3' : 'fx/' + name + '.mp3')
  if (!b || !allowed(3) || performance.now() - started > 550 || (name === 'award' && lastWin >= started))
    return
  const s = ctx.createBufferSource(),
    v = ctx.createGain()
  v.gain.value = (priority ? 0.17 : 0.32) * (name === 'pick' || name === 'soft' ? 0.54 : 1)
  sources.add(s)
  s.onended = () => {
    sources.delete(s)
  }
  s.buffer = b
  s.connect(v).connect(ctx.destination)
  s.start()
}
export function warm(keys: string[]) {
  return Promise.all(keys.map((x) => get(x)))
}
type Line = { file?: string; text?: string; en?: boolean; local?: boolean; slow?: boolean }
function talk(lines: Line[], rank: number, channel: number, then?: () => void) {
  if (!allowed(channel) || priority > rank) return
  hush()
  priority = rank
  const id = sequence
  duck(true)
  async function next() {
    if (id !== sequence) return
    showVoice(false)
    const a = lines.shift()
    if (!a || !allowed(channel)) {
      const nextPrompt = pendingPrompt
      if (nextPrompt && allowed(1)) {
        nextPrompt()
        return
      }
      hush()
      if (allowed(channel)) then?.()
      return
    }
    // On touch devices a suspended context may not resume until after this click.
    // Start the media fallback within the gesture, before any asynchronous fetch.
    if (a.file && ctx?.state === 'running') {
      const b = await get(a.file)
      if (sequence !== id) return
      if (b && ctx.state === 'running') {
        const voice = (active = ctx.createBufferSource())
        voice.buffer = b
        voice.playbackRate.value = a.slow ? 0.76 : 1
        voiceGain = ctx.createGain()
        voice.connect(voiceGain).connect(ctx.destination)
        voice.onended = () => {
          if (sequence === id) {
            active = undefined
            voiceGain = undefined
            void next()
          }
        }
        voice.start()
        showVoice(channel === 1)
        return
      }
    }
    if (a.file && typeof Audio !== 'undefined') {
      const clip = (media = new Audio(asset(a.file)))
      clip.onplaying = () => {
        if (sequence === id && media === clip) showVoice(channel === 1)
      }
      clip.playbackRate = a.slow ? 0.76 : 1
      clip.onended = () => {
        if (sequence === id && media === clip) {
          media = undefined
          void next()
        }
      }
      const fallback = () => {
        if (sequence !== id || media !== clip) return
        media = undefined
        clip.onended = clip.onerror = null
        clip.pause()
        lines.unshift({ ...a, file: undefined })
        void next()
      }
      clip.onerror = fallback
      try {
        void clip.play().catch(fallback)
      } catch {
        fallback()
      }
      return
    }
    if (a.text && synth && typeof SpeechSynthesisUtterance !== 'undefined') {
      const voice = localVoice(!!a.en)
      if (!voice && a.local) {
        void next()
        return
      }
      const u = new SpeechSynthesisUtterance(a.text)
      u.lang = voice?.lang || (a.en ? 'en-US' : 'ar-SA')
      if (voice) u.voice = voice
      u.rate = a.slow ? 0.68 : 0.95
      u.pitch = a.en ? 1.03 : 1.16
      talking = true
      u.onend = u.onerror = () => {
        u.onend = u.onerror = null
        if (id === sequence) {
          talking = false
          void next()
        }
      }
      u.onstart = () => {
        if (sequence === id && talking) showVoice(channel === 1)
      }
      synth.speak(u)
      // Some mobile engines never dispatch end when the selected locale is unavailable.
      if (lines.length)
        setTimeout(() => {
          if (id === sequence && talking && u.onend) {
            u.onend = u.onerror = null
            synth.cancel()
            talking = false
            void next()
          }
        }, 2400)
    } else void next()
  }
  void next()
  // Start fetching the short name while its introduction is still playing.
  if (ctx?.state === 'running' && lines[0]?.file?.startsWith('g/ar/name-')) void get(lines[0].file)
  setTimeout(() => {
    if (id === sequence) hush()
  }, 8500)
}
export function teach(key: string, slow = false, example = false, correct = false) {
  const w = words.find((a) => (example ? a.id === key : a.say === key))
  talk(
    [
      {
        file: 'g/' + (example ? 'ex/' : 'en/') + key + '.mp3',
        text: example ? w?.example : w?.en,
        en: true,
        slow,
      },
    ],
    correct ? 4 : 5,
    1,
  )
}
const clip = (name: string, text?: string): Line => ({ file: 'g/ar/' + name + '.mp3', text })
const english = (key: string, text?: string, slow = false): Line => ({
  file: 'g/en/' + key + '.mp3',
  text: text ?? words.find((w) => w.say === key)?.en,
  en: true,
  slow,
})
export function replayAnswer(key: string, explain?: string, slow = false) {
  enableNarration()
  if (explain && phrases[explain]) talk([phrase(phrases[explain], explain, slow)], 5, 1)
  else teach(key, slow)
}
const phrase = (key: string, text: string, slow = false): Line => ({
  file: 'g/phrases/' + key + '.mp3',
  text,
  en: true,
  slow,
})
function arithmetic(stem: string, slow: boolean) {
  const after = /^(After|Before) (.+)\?$/.exec(stem)
  if (after) {
    const n = byCat[4].find((w) => w.en === after[2])
    if (n) return [phrase(after[1].toLowerCase(), after[1], slow), english(n.say, n.en, slow)]
  }
  const math = /^(\d+) (plus|minus) 1 = \?$/.exec(stem)
  if (math) {
    const n = byCat[4][+math[1]]
    if (n) return [english(n.say, n.en, slow), phrase(math[2], math[2] + ' one', slow)]
  }
  return [{ text: stem, en: true, slow }]
}
// Visual questions can wait briefly for a correction or a short cheer. A tap or an
// audio-only question always has priority, and cancels that pending line.
let pendingPrompt: (() => void) | undefined
export function prompt(card: any, slow = false, automatic = false) {
  if (!card || !allowed(1)) return
  const title = card.title,
    stem = card.stem.text,
    guide = guides[title]
  const intro = guide
    ? clip(automatic && guide === 'gap' ? 'find-letter' : guide, title)
    : phrases[title]
      ? phrase(phrases[title], title, slow)
      : { text: title }
  const only = card.voice && ((!card.stem.art && !stem) || slow)
  const lines: Line[] = only ? [] : [intro]
  if (card.voice) lines.push(english(card.voice, undefined, slow))
  // Reading clues are fixed English sentences. Prefer the device voice on
  // this step and keep the recorded word hidden until the answer is locked.
  else if (guide === 'english' && /^[A-Z].+[.?]$/.test(stem || ''))
    lines.push({ text: stem, en: true, local: true, slow })
  else if (guide === 'number') lines.push(...arithmetic(stem, slow))
  else if (guide === 'opposite') {
    const w = words.find((x) => x.en === stem)
    lines.push(w ? english(w.say, stem, slow) : { text: stem, en: true, slow })
  }
  if (automatic && (priority === 2 || priority === 4) && !only) {
    const resume = () => {
      if (pendingPrompt === resume) talk(lines, 5, 1)
    }
    pendingPrompt = resume
    setTimeout(resume, priority === 2 ? 1280 : 900)
    return
  }
  talk(lines, 5, 1)
}
export function hasLocalArabic() {
  return !!localVoice(false)
}
export function nameStatus(name: string, override?: string) {
  const { entry, text, en } = resolveName(name, override)
  return entry ? 'bank' : text && localVoice(en) ? 'device' : 'fallback'
}
function named(name: string, kind: Cheer | 'name', override?: string): Line[] {
  const { entry, text, en } = resolveName(name, override)
  const label: Line = { text, en, local: true }
  if (entry && (!entry.full || entry.key === 'sumou')) label.file = 'g/ar/name-' + entry.key + '.mp3'
  if (kind === 'name') {
    if (label.file || (!entry && text && localVoice(en))) return [label]
    kind = 'hey'
  }
  const generic = { nice: 'wow', win: 'winner', up: 'leader', hey: 'welcome' }[kind]
  const phrase = {
    nice: 'يا سلام عليك!',
    win: 'مبروك الفوز يا عبقري!',
    up: 'شوفوا مين تقدّم!',
    hey: 'يا هلا فيك!',
  }[kind]
  if (entry?.full) return [clip(kind + '-' + entry.key, phrase)]
  // Names outside the fixed library never become a URL or a cloud speech request.
  if (!entry && (!text || !localVoice(en))) return [clip(generic, phrase)]
  return [
    clip(
      kind === 'up' ? 'leader' : kind,
      kind === 'nice' ? 'ممتاز يا' : kind === 'win' ? 'مبروك يا' : phrase,
    ),
    label,
  ]
}
export function warmCheers(name: string) {
  if (!allowed(2)) return
  const lines = (['nice', 'up', 'win'] as const).flatMap((k) => named(name, k))
  void warm([...new Set(lines.flatMap((line) => (line.file ? [line.file] : [])))])
}
export function treasureCue(kind: 'arrange' | 'solved' | 'chest', name = '') {
  const cue = clip(
    kind,
    { arrange: 'يلّا نرتب الحروف!', solved: 'واو، كلمة صح!', chest: 'فتحت كنز اليوم!' }[kind],
  )
  if (kind === 'arrange') talk([cue], 5, 1)
  else talk(kind === 'chest' ? [cue, ...named(name, 'nice')] : [cue], 2, 2)
}
export function call(text: string, name = '', kind = '') {
  if (kind === 'win' || kind === 'up' || kind === 'nice' || kind === 'hey')
    return talk(named(name, kind), 2, 2)
  if (text.startsWith('أهلًا')) return talk(named(name, 'hey'), 2, 2)
  const clips: Record<string, string> = {
    'تعادل الأبطال': 'draw',
    'أحسنت، أكملت التدريب': 'lesson',
    'باقي عشر ثوانٍ': 'last10',
    'إجابة واحدة وتفوز!': 'last1',
    'اختر بطاقة': 'open',
    'جاهزين يا عباقرة؟': 'ready',
  }
  const cue = clips[text]
  talk([cue ? clip(cue, text) : { text }], 2, 2)
}
export function demo(name: string, kind: Cheer | 'name' | 'owl' = 'nice', override?: string) {
  unlock()
  hush()
  if (prefs[0] || !prefs[2]) {
    prefs[0] = false
    prefs[2] = true
    saveSound()
    void theme(playing)
  }
  if (kind === 'owl') talk([clip('owl', 'أنا بومة السباق، يلا نتعلم ونلعب!')], 2, 2)
  else talk(named(name, kind, override), 2, 2)
  void fx(kind === 'win' ? 'win' : 'bell')
}
export function finishSolo(name: string, right: number, wrong: number, record: boolean, training: boolean) {
  const lines = right ? named(name, 'nice') : []
  const cue = training
    ? 'again'
    : right >= 5 && !wrong
      ? 'perfect'
      : record
        ? 'record'
        : right > 0
          ? 'improve'
          : 'solo'
  talk([...lines, clip(cue, 'جولة حلوة، نعيدها؟')], 2, 2)
}
export function count(n: number) {
  if (n >= 1 && n <= 3) talk([clip('count' + n, String(n))], 3, 2)
  else if (!n) {
    talk([clip('go', 'انطلق!')], 2, 2)
    void fx('launch')
  }
}
let variant = 0
export type ResponseCue = {
  ok: boolean
  key?: string
  name: string
  streak: number
  mastered?: boolean
  praise?: boolean
  free?: boolean
  explain?: string
  finalStep?: boolean
  lead?: boolean
}
export function respond({
  ok,
  key,
  name,
  streak,
  mastered,
  praise,
  free,
  explain,
  finalStep,
  lead,
}: ResponseCue) {
  hush()
  void fx(ok ? 'bell' : 'soft')
  const lines: Line[] = []
  const sentence = explain && phrases[explain]
  if (sentence && explain) lines.push(phrase(sentence, explain))
  else if (key) lines.push(english(key))
  let cheer: Line[] = []
  if (allowed(2)) {
    if (!ok && free) cheer = [clip(variant++ % 2 ? 'retry' : 'next')]
    else if (ok && finalStep) cheer = [clip('last1', 'باقي إجابة!')]
    else if (ok && lead) cheer = named(name, 'up')
    else if (ok && mastered) cheer = [clip('master', 'أتقنت الكلمة!')]
    else if (ok && praise) {
      const milestone = streak === 10 ? 'ten' : streak === 5 ? 'five' : streak === 3 ? 'three' : ''
      if (milestone && free) cheer = [clip(milestone)]
      else if (streak > 1 && streak !== 5) {
        const pool = free
          ? ['star', 'step', 'wow', 'creative', 'kafu']
          : ['great', 'creative', 'good', 'kafu', 'bravo']
        cheer = [clip(pool[variant++ % pool.length])]
      } else cheer = named(name, 'nice')
    }
  }
  // Corrections are always heard first. In the untimed quiz the mascot
  // waits until the answer ends. Timed rounds have only 850 ms of feedback.
  const praiseNow = () => {
    if (cheer.length) talk(cheer, 2, 2)
  }
  if (lines.length && allowed(1) && (free || !ok || !cheer.length || sentence))
    talk(lines, 4, 1, free ? praiseNow : undefined)
  else praiseNow()
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hush()
    for (const node of sources) node.stop()
    const resume = playing
    void theme(false)
    playing = resume
  } else if (playing) void theme(true)
})
