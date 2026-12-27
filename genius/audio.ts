import { words } from './catalog'
export const channels = ['كتم الجميع', 'النطق التعليمي', 'المعلّق', 'المؤثرات', 'الخلفية']
export const prefs: boolean[] = JSON.parse(localStorage.geniusSound || '[false,true,true,true,true]')
const cache = new Map<string, Promise<AudioBuffer | undefined>>()
let ctx: AudioContext | undefined,
  active: AudioBufferSourceNode | undefined,
  media: HTMLAudioElement | undefined,
  music: AudioBufferSourceNode | undefined,
  level: GainNode | undefined
let priority = 0,
  sequence = 0,
  talking = false,
  playing = false
const synth = window.speechSynthesis
synth?.getVoices()
const names: Record<string, string> = {
  معجب: 'moajeb',
  ريان: 'rayan',
  نايف: 'naif',
  نائف: 'naif',
  naif: 'naif',
  rayan: 'rayan',
  moajeb: 'moajeb',
}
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
      fetch('/lammah/' + file, { cache: 'force-cache' })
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
export function hush() {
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
  active?.stop()
  active = undefined
  if (level) level.gain.value = 0.065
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
export async function fx(name = 'pick') {
  if (!ctx || !allowed(3)) return
  const b = await get('fx/' + name + '.mp3')
  if (!b || !allowed(3)) return
  const s = ctx.createBufferSource(),
    v = ctx.createGain()
  v.gain.value = priority ? 0.075 : 0.21
  s.buffer = b
  s.connect(v).connect(ctx.destination)
  s.start()
  s.stop(ctx.currentTime + (name === 'win' ? 2.2 : 0.47))
}
export function warm(keys: string[]) {
  return Promise.all(keys.map((x) => get(x)))
}
type Line = { file?: string; text?: string; en?: boolean; local?: boolean; slow?: boolean }
function talk(lines: Line[], rank: number, channel: number) {
  if (!allowed(channel) || priority > rank) return
  hush()
  priority = rank
  const id = sequence
  if (level) level.gain.value = 0.012
  async function next() {
    if (id !== sequence) return
    showVoice(false)
    const a = lines.shift()
    if (!a || !allowed(channel)) {
      hush()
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
        voice.connect(ctx.destination)
        voice.onended = () => {
          if (sequence === id) {
            active = undefined
            void next()
          }
        }
        voice.start()
        showVoice(channel === 1)
        return
      }
    }
    if (a.file && typeof Audio !== 'undefined') {
      const clip = (media = new Audio('/lammah/' + a.file))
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
    if (a.text && synth) {
      const lang = a.en ? 'en' : 'ar',
        voice = synth.getVoices().find((v) => v.localService && v.lang.startsWith(lang))
      if (!voice && a.local) {
        void next()
        return
      }
      const u = new SpeechSynthesisUtterance(a.text)
      u.lang = voice?.lang || (a.en ? 'en-US' : 'ar-SA')
      if (voice) u.voice = voice
      u.rate = a.slow ? 0.68 : 0.95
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
export function prompt(card: any, slow = false) {
  if (!card) return
  const line: Line = { text: card.title, en: card.title === 'How many apples?' }
  const audio: Line = card.voice
    ? {
        file: 'g/en/' + card.voice + '.mp3',
        text: words.find((w) => w.say === card.voice)?.en,
        en: true,
        slow,
      }
    : { text: card.stem.text, en: !!card.stem.text?.match(/[a-z]/i), slow }
  const only = card.voice && ((!card.stem.art && !card.stem.text) || slow)
  talk(
    only ? [audio] : [line, ...(card.title.includes('الناقص') || card.kind !== 'pick' ? [] : [audio])],
    5,
    1,
  )
}
export function say(text: string, en = false) {
  talk([{ text, en }], 3, 1)
}
export function call(text: string, name = '', kind = '') {
  const key = name.toLowerCase().replace(/[\u064b-\u065f\u0640]/g, '')
  const file = Object.hasOwn(names, key) ? names[key] : ''
  if (file && (kind === 'win' || kind === 'up'))
    return talk([{ file: 'fx/' + (kind === 'up' ? 'up' : '') + file + '.wav' }], 2, 2)
  const clips: Record<string, string> = { 'تعادل الأبطال': 'draw', 'أحسنت، أكملت التدريب': 'nice' }
  const greeting =
    text.startsWith('أهلًا') && !synth?.getVoices().some((v) => v.localService && v.lang.startsWith('ar'))
  const lines: Line[] = [
    { text, file: greeting ? 'fx/welcome.mp3' : clips[text] ? 'fx/' + clips[text] + '.wav' : undefined },
  ]
  if (name) lines.push({ text: name, local: true, en: /^[a-z]/i.test(name) })
  talk(lines, 2, 2)
}
export function count(n: number) {
  if (n >= 1 && n <= 3)
    talk([{ file: 'fx/' + ['', 'one', 'two', 'three'][n] + '.wav', text: String(n) }], 3, 2)
  else if (!n) fx('launch')
  else fx('pick')
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hush()
    const resume = playing
    void theme(false)
    playing = resume
  } else if (playing) void theme(true)
})
