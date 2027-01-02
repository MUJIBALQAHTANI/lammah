import {localAudio} from './voice-policy'
import { lookupName, getReading } from '../genius/names'
export const asset = '/lammah/stories/'
export const soundPrefs = JSON.parse(
  localStorage.storiesMixer || '{"voice":true,"music":true,"fx":true,"light":false}',
)
soundPrefs.characters??=true
soundPrefs.chat??=true
soundPrefs.quality??='medium'
let frame=0
function closeMouth(){
 cancelAnimationFrame(frame)
 document.documentElement.style.setProperty('--opening','0')
}
function animateMouth(buffer:AudioBuffer,k:number){
 if(soundPrefs.light||matchMedia('(prefers-reduced-motion: reduce)').matches||!ctx)return
 const pcm=buffer.getChannelData(0),when=ctx.currentTime,hz=soundPrefs.quality==='low'?20:30
 const size=Math.floor(buffer.sampleRate/hz),curve:number[]=[]
 for(let i=0;i<pcm.length;i+=size){
  let energy=0
  for(let j=i;j<Math.min(i+size,pcm.length);j+=4)energy+=pcm[j]*pcm[j]
  const rms=Math.sqrt(4*energy/size)
  curve.push(rms<.012?0:rms<.04?.3:rms<.085?.65:1)
 }
 let prior=-1
 function step(){
  if(!ctx||k!==serial||!talk||soundPrefs.light)return closeMouth()
  const index=Math.floor((ctx.currentTime-when)*hz)
  if(prior!==index){prior=index;document.documentElement.style.setProperty('--opening',String(curve[index]||0))}
  frame=requestAnimationFrame(step)
 }
 step()
}
let lastMatch = -1,
  lastDifference = -1
let ctx: AudioContext | undefined,
  bed: GainNode,
  loop: AudioBufferSourceNode | undefined,
  talk: AudioBufferSourceNode | undefined,
  serial = 0,
  track = -1,
  publicAudio = true
let leaving=false,loader=new AbortController(),deferredPlan:any
if(typeof window!=='undefined'){
 window.addEventListener('pagehide',()=>{leaving=true;loader.abort();stop();deferredPlan=undefined})
 window.addEventListener('pageshow',()=>{if(leaving){leaving=false;loader=new AbortController()}})
}
const media = new Map<string, Promise<AudioBuffer | undefined>>()
export const errors = new Set<string>()
function load(name: string) {
  if (!ctx||leaving) return
  const url = localAudio(name)
  if (!media.has(url))
    media.set(
      url,
      fetch(url, { cache: 'force-cache',signal:loader.signal })
        .then((r) => {
          if (!r.ok) throw Error()
          return r.arrayBuffer()
        })
        .then((b) => ctx!.decodeAudioData(b))
        .catch((error) => {
          media.delete(url)
          if(!leaving&&error?.name!=='AbortError')errors.add(url)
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
    for (const f of ['f0', 'b0', 'f3', 'f6', 'm0']) void load(f)
  }
  void ctx.resume()
  if(deferredPlan)direct(deferredPlan)

}
function duck(v: boolean) {
  if (ctx) bed.gain.setTargetAtTime(v ? 0.018 : 0.135, ctx.currentTime, 0.07)
}
function stop() {
  closeMouth()
  serial++
  talk?.stop()
  talk = undefined

  duck(false)
}
export function config(key: string) {
  soundPrefs[key] = !soundPrefs[key]
  localStorage.storiesMixer = JSON.stringify(soundPrefs)
  if (!soundPrefs.voice||key==='characters'&&!soundPrefs.characters) stop()
  if(key==='light'&&soundPrefs.light)closeMouth()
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
export async function line(name: number, force = false, done?: () => void) {
  if(!recorded.has(name))return
  if(!soundPrefs.characters&&[1,2,7,12,13,14,15,309,310,311,312,313,314,315].includes(name))return
  if (!ctx || !soundPrefs.voice || (!force && !publicAudio)) return
  stop()
  const k = serial,
    b = await load('b' + name)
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
      closeMouth()
      talk = undefined
      duck(false)
      done?.()
    }
  }
  talk.start()
  animateMouth(b,k)
}
const salutations=['معجب','سمو','نايف','ريان','عبدالله','منصور','عبدالرحمن','خالد','فهد','تركي','نورة','سارة',...'ليان|سلمان|فارس|محمد|أحمد|علي|سعود|فيصل|سلطان|عمر|بدر|ماجد|يوسف|عبدالعزيز|حمد|إبراهيم|مشعل|راكان|نواف|زياد|سعد|عبيد|جود|ريم|لين|مها|هيا|الجوهرة|حصة|لجين|رهف|رغد|ريتال|ريماس|العنود|عبير|دانة|غلا|رانيا|لارا|مريم|فاطمة|جنى|ديم|لمى|ملك|أبو راشد|أبو ناصر'.split('|')]
function normalized(n:string){return n.normalize('NFKC').replace(/[\p{M}ـ ]/gu,'').replace(/[أإآ]/g,'ا').replace(/ه$/,'ة')}
export function callIndex(name:string,hint=getReading(name)){
 const n=hint||name, entry=lookupName(n)
 return salutations.findIndex(x=>normalized(x)===normalized(n)||(entry&&lookupName(x)?.key===entry.key))
}
export function nameCall(n:string,hint=getReading(n),force=false){
 const index=callIndex(n,hint)
 const nID=index<12?25+index:246+index
 void line(index>=0&&recorded.has(nID)?nID:force?6:[6,314,315][Math.floor(Math.random()*3)],force)
}
const paired='time gate lead walk who spot side react shade lamp pair clock route back end exit fgate fmain fspot ride parking'.split(' ')
const single='time elapsed ride gate mark object order seat photo move route pass night'.split(' ')
const recorded=new Set<number>(Array.from({length:318},(_,i)=>i))
export function questionClip(mode:number,id:string,file:number){
 if(id==='scene'+file&&file>=1&&file<=30)return 70+file
 if(id.startsWith('custom'))return 307
 const food=['paid','price','method','drink','bill'].indexOf(id)
 if(food>=0)return 101+food
 if(id==='ftime')return 226
 if(id==='fodd')return 227
 const venue=['main','odd','detail','fdetail'].indexOf(id)
 if(venue>=0&&file>=1&&file<=30)return 106+(file-1)*4+venue

 const i=(mode===6?single:paired).indexOf(id)
 const clip=i+(mode===6?58:37)
 return i>=0?clip:-1
}
let warned=''
export function warning(s:any){
 const k=s.rid+'-'+s.step
 if(warned!==k&&!talk&&recorded.has(16)){warned=k;void line(16)}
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
let generation=0
export function direct(s: any) {
  const ticket=++generation
  deferredPlan=undefined
  if(s?.phase==='plan'){
    stop()
    if(!ctx){deferredPlan=s;return}
    // Give WebKit navigation a chance to cancel this step before prefetching case clips.
    window.setTimeout(()=>{if(ticket===generation&&!leaving)playPhase(s)},550)
    return
  }
  playPhase(s)
}
function playPhase(s:any){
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
    const intro=227+s.case.id
    if(publicAudio&&soundPrefs.voice&&s.case.id>=1&&s.case.id<=30)void load('b'+intro)
    line(s.cfg.mode===6&&!s.members.find((p:any)=>p.id===s.pair[0])?.female?17:s.cfg.mode===7?316:3,false,()=>{
      if(s.case.id>=1&&s.case.id<=30)void line(intro)
    })
    if(publicAudio&&soundPrefs.voice)for(const i of [4,1,2,7,9]) void load('b'+i)
    void load('m4')
    setTimeout(()=>{if(track===2)music(3)},3500)
  }
  if(phase==='ask'){
    fx(s.q.kind==='open'?5:6)
    const firstSpeaker=s.members.find((m:any)=>m.id===s.pair[0])
    const original=questionClip(s.cfg.mode,s.q.id,s.case.id)
    const clip=s.q.id.startsWith('card')||s.q.id.startsWith('verify-')||s.q.id.startsWith('custom')||original<0||s.cfg.mode===6&&firstSpeaker?.female?-1:original
    const ask=()=>clip<0?fx(5):void line(clip)
    if(clip>=0)void load('b'+clip)
    if(!s.history.length&&s.cfg.mode!==6)line(4,false,ask)
    else ask()
    for(const n of ['f7','f3','f8'])void load(n)
  }
  if(phase==='reveal'){
    const k=serial,h=s.history.at(-1),n=s.history.length
    fx(2)
    setTimeout(()=>{
      if(k!==serial)return
      if(h.status==='MATCH'){
        fx(7)
        if(lastMatch<0||n-lastMatch>=3){
          if(s.cfg.mode===6){if(h.q.id==='elapsed')line(13)}
          else line([2,15,310,311][(s.serial+Math.floor(n/3))%4])
          lastMatch=n
        }
      }else if(h.status==='CONTRADICTION'){
        fx(3)
        if(lastDifference<0||n-lastDifference>=2){
          line(s.cfg.mode===6?12:[1,14,312,313][(s.serial+Math.floor(n/2))%4])
          lastDifference=n
        }
      }
    },650)
  }
  if(phase==='defend'){fx(4);line(s.history.some((h:any)=>h.status==='CONTRADICTION')?7:309)}
  if(phase==='vote')line(5)
  if(phase==='jury'){
    fx(0)
    if(s.cfg.mode!==7)line(s.decision<0?308:8)
    void load('m9')
  }
  if(phase==='end'){
    music(9);fx(11)
    if(s.cfg.mode===7)line(!s.team?.enough?317:s.team?.won?10:11)
    else line(s.serial%2?9:18,false,()=>{
      if(!s.pair.some((id:string)=>s.members.find((m:any)=>m.id===id)?.female))void line((s.cfg.mode===6?19:21)+s.final.truth)
    })
    setTimeout(()=>{if(track===9)music(10)},6500)
  }
}
