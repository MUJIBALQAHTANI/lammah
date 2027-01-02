import BoomHelp from './BoomHelp'
import {useEffect,useRef,useState} from 'react'
import './gate.css'

const games=[
 {id:'duel',name:'حجرة ورقة مقص',notes:[392,523,784]},
 {id:'worms',name:'ساحة التنين',notes:[247,370,494,740]},
 {id:'boom',name:'قنبلة الغدر',notes:[196,294,392,784]},
 {id:"genius",name:"سباق العباقرة",notes:[523,659,784,1047]},
 {id:"stories",name:"وحّدوا أقوالكم",notes:[220,330,277,440]}
]
export default function Gate(){
 const guide=useRef<HTMLDialogElement>(null)
 const [mute,setMute]=useState(()=>localStorage.gateMute==='1')
 const [chosen,choose]=useState('')
 const audio=useRef<AudioContext|null>(null)
 const navigating=useRef(false)
 const welcome=useRef<HTMLAudioElement|null>(null)
 const greeted=useRef(false)
 function greet(){
  const clip=welcome.current
  if(!clip||greeted.current||!clip.paused||clip.error)return
  void clip.play().catch(()=>{/* Retry on the first user gesture. */})
 }
 useEffect(()=>{
  const clip=new Audio('/lammah/fx/welcome.mp3')
  welcome.current=clip
  clip.onplaying=()=>{greeted.current=true}
  if(localStorage.gateMute!=='1')greet()
  return ()=>{clip.pause();welcome.current=null}
 },[])
 useEffect(()=>{
  function reset(){navigating.current=false;choose('')}
  window.addEventListener('pageshow',reset)
  return ()=>window.removeEventListener('pageshow',reset)
 },[])
 function chime(notes:number[]){
  try{
   const ctx=audio.current??=new AudioContext()
   void ctx.resume()
   notes.forEach((freq,i)=>{
    const start=ctx.currentTime+i*.062
    const osc=ctx.createOscillator(),gain=ctx.createGain()
    osc.type=i?'sine':'triangle'
    osc.frequency.setValueAtTime(freq*.94,start)
    osc.frequency.exponentialRampToValueAtTime(freq,start+.022)
    gain.gain.setValueAtTime(.0001,start)
    gain.gain.exponentialRampToValueAtTime(.105,start+.01)
    gain.gain.exponentialRampToValueAtTime(.0001,start+.23)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start);osc.stop(start+.24)
   })
  }catch{/* Navigation still works on devices without audio. */}
 }
 return <div className="throne" dir="rtl" onClickCapture={e=>{
  if(!mute&&!(e.target as Element).closest('.gateSound'))greet()
 }}>
  <div className="sky" aria-hidden="true">{Array.from({length:54},(_,i)=><i key={i} style={{left:(i*37.7)%100+'%',top:(i*i*17.1)%100+'%',animationDelay:-i*.39+'s'}}/>)}</div>
  <button className="gateSound" aria-label={mute?'تشغيل صوت القائمة':'كتم صوت القائمة'} aria-pressed={!mute} onClick={()=>{
   if(mute){
    if(greeted.current)chime([523,784])
    else greet()
   }else welcome.current?.pause()
   localStorage.gateMute=mute?'0':'1';setMute(!mute)
  }}><svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none"><path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/>{mute?<path d="m16 10 5 5m0-5-5 5"/>:<path d="M16 9q3 3 0 6M19 5q6 7 0 14"/>}</svg></button>
  <div className="gateLogo">
   <img src="/lammah/icon-192.png" alt="" />
   <h1>عرش التحدّي</h1>
   <div>اختر لعبتك</div>
  </div>
  <nav aria-label="الألعاب" className="gameGates">
   {games.map(g=><a key={g.id} href={'/lammah/'+g.id+'/' + (g.id==='worms'?'?arena=2':'')} className={'gate gate-'+g.id+(chosen===g.id?' opening':'')} onClick={e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
    e.preventDefault()
    if(navigating.current)return
    navigating.current=true;choose(g.id)
    const href=e.currentTarget.href
    if(!mute)chime(g.notes)
    const clip=welcome.current
    const started=performance.now()
    function enter(){
     if(!mute&&clip&&!clip.paused&&!clip.ended&&performance.now()-started<2200){
      window.setTimeout(enter,60)
      return
     }
     location.assign(href)
    }
    window.setTimeout(enter,mute?100:380)
   }}>
    <div className="gateArt" style={{backgroundImage:'url(/lammah/g/'+(g.id==='genius'?'owl':g.id)+'.webp)'}}/>{g.id==='stories'&&<i className="newG">جديدة</i>}
    <div className="gateCaption"><span>{g.name}</span><b aria-hidden="true">◀</b></div>
   </a>)}
  </nav>
  <div className="signature"><button className="bGuide" onClick={()=>guide.current?.showModal()}>كيف ألعب؟</button>
  <dialog className="bGuideBox" ref={guide}><button className="guideClose" onClick={()=>guide.current?.close()}>×</button><h2>دليل التحدّيات</h2>
  <h3>حجرة ورقة مقص</h3><p>سجّل اسمك واختر حركة قبل نهاية العشر ثواني. الورقة تغطّي الحجر، والحجر يكسر المقص، والمقص يقص الورقة.</p>
  <h3>ساحة التنين</h3><p>وجّه تنينك نحو الطعام وابتعد عن الحدود وأجسام التنانين. السرعة تستهلك نقاطك. سابق اللاعبين للتاج الذهبي لتكسب ١٠٠ نقطة. إذا انهزم تنين، يقدر الباقون يجمعون نقاطه من الجواهر البنفسجية خلال ٢٠ ثانية. تبدأ كل محاولة من الصفر.</p>
  <BoomHelp home/>
  <h3>وحّدوا أقوالكم</h3><p>من لاعبين إلى ١٢. تحدّوا أبو ناصر كثنائي، أو واجهوا بعضكم. اتفقوا سرًا، ثم جاوبوا كل واحد لحاله. المحققون يفحصون الأدلة ويصوّتون على المسؤول.</p><h3>سباق العباقرة</h3><p>ابدأ بدرس مصوّر، أو اختر تحديًا. اسمع واضغط الإجابة وتابع سباقك نحو التاج.</p></dialog><span>✦　 ألعاب معجب 　✦</span></div>
 </div>
}
