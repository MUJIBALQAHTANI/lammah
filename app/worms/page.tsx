'use client'
import {useRef,useState,useEffect,type PointerEvent} from 'react'
const portraits=['زمرد','جوري','ليان','دانة','الفارس','الأمير','المحارب','الشيخ','لولو','سعد','نور','الطيّار','الصقر','النمر الثلجي','الجمل','الأسد']
function Portrait({n}:{n:number}){return <span className="portrait" role="img" aria-label={portraits[n]} style={{backgroundPosition:(n%4)*100/3+'% '+Math.floor(n/4)*100/3+'%'}}/>}
import {capacity,colors,dragons,skinColors,tier,type Worm} from './engine'
import {renderer,unpack,type Frame,type Input} from './draw'
import './worms.css'
const labels=['العنقاء','الجليد','البرق','المخلب','الكرز','الهلال','الصقر','الحمم','اللؤلؤ','الشمس','الفراشة','المجرّة']
const pattern=(i:number)=>({backgroundImage:i<6?"url('/lammah/scales.jpg')":"url('/lammah/scales-dawn.webp')",backgroundSize:'300% 200%',backgroundPosition:(i%3)*50+'% '+Math.floor(i%6/3)*100+'%'})
function Badge({i}:{i:number}){
 return <i className="dragonBadge" style={{backgroundPosition:i*50+'% center'}}/>
}
export default function Worms(){
 const [name,setName]=useState(''),[pic,pick]=useState(4),[color,tint]=useState(6),[mode,setMode]=useState('loading'),[notice,tell]=useState(''),[muted,mute]=useState(false),[hero,setHero]=useState<Worm>(),[rank,setRank]=useState<Worm[]>([]),[best,record]=useState(0)
 const canvas=useRef<HTMLCanvasElement>(null),dialog=useRef<HTMLDialogElement>(null),draw=useRef<ReturnType<typeof renderer>|null>(null)
 const control=useRef<Input>({angle:null,boost:false,stick:[]}),pointer=useRef(-1),token=useRef(''),session=useRef(0),timer=useRef(0),previous=useRef<Worm|null>(null)
 const audio=useRef<AudioContext|null>(null),clips=useRef<Record<string,AudioBuffer>>({}),silent=useRef(false)
 const assets=useRef(new Map<string,Promise<ArrayBuffer|undefined>>())
 function warmAudio(){
 for(const key of ['upnaif','upmoajeb','uprayan','hit','roar','launch','pick']){
 if(assets.current.has(key))continue
 const url='/lammah/fx/'+key+(key.startsWith('up')?'.wav':'.mp3')
 assets.current.set(key,fetch(url,{priority:'low'}).then(r=>r.arrayBuffer()).catch(()=>undefined))
 }
 }
 function unlock(){
 if(audio.current){void audio.current.resume();return}
 if(!window.AudioContext)return
 const a=audio.current=new AudioContext()
 void a.resume()
 window.speechSynthesis?.getVoices()
 warmAudio()
 for(const [key,bytes] of assets.current)bytes.then(data=>{
 if(data)return a.decodeAudioData(data).then(b=>clips.current[key]=b)
 }).catch(()=>{})
 }
 const [loot,setLoot]=useState(0)
 const crowns=useRef(0)
 const [ping,setPing]=useState(0),[call,show]=useState<{player:Worm,pos:number}>()
 const voice=useRef<AudioBufferSourceNode|null>(null),timeout=useRef(0),speaking=useRef(false)
 function stopVoice(){
 clearTimeout(timeout.current);timeout.current=0;show(undefined)
 voice.current?.stop();voice.current=null
 if(speaking.current)window.speechSynthesis?.cancel()
 speaking.current=false
 }
 function announce(player:Worm,pos:number){
 show({player,pos})
 if(silent.current)return
 const first=player.name.normalize('NFD').replace(/[\p{M}ـ]/gu,'').split(' ')[0].toLowerCase()
 const key=['معجب','moajeb'].includes(first)?'upmoajeb':['ريان','rayan','rayyan'].includes(first)?'uprayan':['نايف','naif','nayef'].includes(first)?'upnaif':''
 if(key&&clips.current[key]){sound(key);return}
 const synth=window.speechSynthesis
 if(!synth)return
 const phrase=new SpeechSynthesisUtterance(player.name+(pos===1?' في الصدارة!':' يتقدّم!'))
 phrase.lang='ar-SA'
 const local=synth.getVoices().find(v=>v.localService&&/^ar/i.test(v.lang))
 if(!local&&synth.getVoices().length)return
 if(local)phrase.voice=local
 speaking.current=true;synth.speak(phrase)
 }
 function sound(key:string){
 const a=audio.current,b=clips.current[key]
 if(silent.current||!a||!b)return
 const src=a.createBufferSource(),gain=a.createGain()
 if(key.startsWith('up'))voice.current=src
 src.buffer=b;src.playbackRate.value=key==='pick'?1.5+Math.random()*.5:1
 gain.gain.value=key==='pick'?.22:.44;src.connect(gain).connect(a.destination);src.start()
 if(key==='pick'){gain.gain.exponentialRampToValueAtTime(.001,a.currentTime+.32);src.stop(a.currentTime+.34)}
 }
 function leave(){
 stopVoice()
 clearTimeout(timer.current);session.current++
 if(previous.current&&!previous.current.dead)leaveBeacon(API+'/api/worms',new Blob([JSON.stringify({token:token.current,op:'leave'})],{type:'application/json'}))
 previous.current=null;draw.current?.destroy();draw.current=null;setMode('setup');tell('')
 }
 useEffect(()=>{
 const forest=new Image()
 forest.src='/lammah/woods.jpg'
 warmAudio()
 token.current=crypto.randomUUID();setMode('setup')
 setName(localStorage.wormName||localStorage.viewerName||'')
 pick(Math.max(0,Math.min(15,parseInt(localStorage.lammaAvatar??'4')||0)))
 const saved=Number(localStorage.dragonSuit)
 tint(skinColors.includes(saved)?saved:6)
 localStorage.dragonKey??=sessionStorage.dragonKey||crypto.randomUUID()
 record(Number(localStorage.wormBest)||0);silent.current=localStorage.wormSound==='off';mute(silent.current)
 window.addEventListener('pagehide',leave)
 function release(){control.current.boost=false;control.current.stick=[];pointer.current=-1}
 window.addEventListener('blur',release)
 return()=>{window.removeEventListener('pagehide',leave);window.removeEventListener('blur',release);leave();void audio.current?.close()}
 },[])
 async function play(){
 if(!name.trim())return
 localStorage.wormName=name;localStorage.lammaAvatar=String(pic);localStorage.dragonSuit=String(color)
 unlock();tell('');setMode('joining')
 const id=++session.current
 control.current={angle:null,boost:false,stick:[]};pointer.current=-1;previous.current=null
 const input=control.current
 token.current=crypto.randomUUID()
 const ticket=token.current
 let started=false,failures=0,seq=0,pending=0,applied=0,stamp=-1,ended=false
 let board:Worm[]=[],latency=0,lastPacket=0,lastFrame=0,lastSent=0,lastAim:number|null=null,lastBoost=false
 const queue=new Set<string>(),heard=new Map<string,number>()
 function nextCall(){
 if(ended||id!==session.current)return
 const player=board.find(o=>queue.has(o.id))
 if(!player){queue.clear();return}
 queue.delete(player.id);heard.set(player.id,performance.now())
 announce(player,board.indexOf(player)+1)
 timeout.current=window.setTimeout(()=>{stopVoice();timeout.current=0;nextCall()},2300)
 }
 timeout.current=0
 function schedule(delay=85){
 if(ended||session.current!==id)return
 clearTimeout(timer.current)
 timer.current=window.setTimeout(poll,failures?240:delay)
 }
 async function poll(){
 if(session.current!==id||ended)return
 // Pipeline input under high RTT, with backpressure during outages.
 const clock=performance.now()
 const turning=input.angle!==lastAim||input.boost!==lastBoost
 if(started&&clock-lastPacket>1200)tell('الاتصال متأخر… الحركة مستمرة')
 if(pending>=10||(!turning&&clock-lastSent<120&&started)){schedule(30);return}
 lastSent=clock;lastAim=input.angle;lastBoost=input.boost
 const t=performance.now(),order=++seq,joining=!started
 pending++
 if(started)schedule()
 try{
 const response=await request(API+'/api/worms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:started?'move':'join',token:ticket,map:2,dawn:true,compact:true,blue:true,reuseFood:true,fast:true,patchFood:true,seq:order,...(joining?{name,pic,color,recovery:localStorage.dragonKey}:{}),angle:input.angle,boost:input.boost}),signal:AbortSignal.timeout(joining?8000:4900)})
 const s=await response.json() as Frame&{error?:string}
 if(session.current!==id){
 if(joining&&response.ok)leaveBeacon(API+'/api/worms',new Blob([JSON.stringify({token:ticket,op:'leave'})],{type:'application/json'}))
 return
 }
 if(ended||order<=applied)return
 if(!response.ok){
 if(response.status>=500)throw Error()
 if(response.status===409&&s.error?.includes('تحدّثت الخريطة')){
 const fresh=new URL(location.href)
 if(!fresh.searchParams.has('refresh')){
 leave();tell('نحدّث الساحة…')
 fresh.searchParams.set('refresh',String(Date.now()))
 location.replace(fresh.href)
 return
 }
 }
 leave();tell(s.error||'تعذّر الدخول');return
 }
 applied=order
 lastPacket=performance.now()
 const elapsed=lastPacket-t
 failures=0;tell('')
 if(!joining){latency=latency ? .8*latency+.2*elapsed:elapsed;setPing(Math.round(latency))}
 else setPing(0)
 // Coalesce replies after stalls, but keep updating even on a sustained slow link.
 if(s.at<=stamp)return
 if(elapsed>1600&&lastPacket-lastFrame<120&&!s.worms.some(v=>v.id===s.id&&v.dead))return
 lastFrame=lastPacket
 stamp=s.at
 unpack(s)
 setLoot(s.loot?.reduce((sum,g)=>sum+g.value,0)||0)
 if(started&&s.crowns>crowns.current)sound('pick')
 crowns.current=s.crowns
 const w=s.worms.find(a=>a.id===s.id)
 if(!w)throw Error()
 if(!started){
 started=true
 draw.current?.destroy();draw.current=renderer(canvas.current!,input);setMode('live');sound('launch');schedule()
 }
 if(previous.current&&w.kills>previous.current.kills)sound('roar')
 if(!w.score)input.boost=false
 previous.current=w;setHero({...w});const sorted=s.worms.filter(p=>!p.dead).sort((a,b)=>b.score-a.score)
 sorted.forEach((o,i)=>{
 const before=board.findIndex(v=>v.id===o.id)
 if(!o.bot&&before>i&&performance.now()-(heard.get(o.id)??-Infinity)>4500)queue.add(o.id)
 if(before<i)queue.delete(o.id)
 })
 board=sorted;setRank(sorted)
 if(!w.dead&&!timeout.current&&queue.size)nextCall()
 draw.current?.set({...s,worms:s.worms.map(o=>({...o}))},Math.min(elapsed*1.15,latency*.35+elapsed*.65))
 if(w.score>Number(localStorage.wormBest||0)){record(w.score);localStorage.wormBest=String(w.score)}
 if(w.dead){stopVoice();ended=true;clearTimeout(timer.current);sound('hit');timer.current=window.setTimeout(()=>{if(id===session.current){setMode('lost');draw.current?.destroy()}},720);return}
 }catch{
 if(session.current!==id||ended||order<=applied)return
 if(++failures>5&&(!started||performance.now()-lastPacket>8500)){leave();tell('تعذّر الاتصال. تحقق من الشبكة ثم جرّب مجددًا');return}
 if(failures>1)tell('جارٍ استعادة الاتصال…')
 }finally{pending--;if(!started)schedule()}
 }
 void poll()
 }
 function steer(e:PointerEvent<HTMLCanvasElement>){
 const input=control.current
 const touch=e.pointerType!=='mouse'
 if(touch&&pointer.current!==e.pointerId)return
 const [x,y]=touch?input.stick:[innerWidth/2,canvas.current!.clientHeight/2]
 const dx=e.clientX-x,dy=e.clientY-y,d=Math.hypot(dx,dy)
 if(d<7)return
 input.angle=Math.atan2(dy,dx)
 if(touch)input.stick=[x,y,x+dx*Math.min(1,48/d),y+dy*Math.min(1,48/d)]
 }
 function release(e:PointerEvent<HTMLCanvasElement>){
 if(e.pointerType==='mouse')control.current.boost=false
 if(pointer.current===e.pointerId){pointer.current=-1;control.current.stick=[]}
 }
 const danger=tier(rank.find(o=>!o.bot)?.score||0)
 const live=mode==='live',lost=mode==='lost'
 const audioButton=<button className="wSound" aria-label={muted?'تشغيل الصوت':'كتم الصوت'} onClick={()=>{unlock();silent.current=!muted;if(!muted)stopVoice();localStorage.wormSound=muted?'on':'off';mute(!muted);sound('pick')}}>{muted?'🔇':'🔊'}</button>
 return <div className="wormPage">
 <canvas className="field" ref={canvas} hidden={!live&&!lost} onContextMenu={e=>e.preventDefault()} onPointerMove={steer} onPointerDown={e=>{
 e.currentTarget.setPointerCapture(e.pointerId)
 if(e.pointerType==='mouse'){steer(e);control.current.boost=!!hero?.score}else{pointer.current=e.pointerId;control.current.stick=[e.clientX,e.clientY,e.clientX,e.clientY]}
 }} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}/>
 {!live&&!lost&&<div className="wSetup">
 <div className="wBar"><a href="/lammah/">‹ الألعاب</a><b>عرش التحدّي</b>{audioButton}</div>
 <div className="wBanner"><div><b>ساحة</b><h1>التنين</h1><span>سباق بلا نهاية</span></div></div>
 <div className="dragonStrip">{dragons.map((name,i)=><div key={name}><Badge i={i}/><span>{name}<small>{'خصمك الذكي'}</small></span></div>)}</div>
 <div className="wBox">
 <div className="previewW" style={{color:colors[color]}}>{Array.from({length:7},(_,i)=><i key={i} style={{...pattern(skinColors.indexOf(color)),animationDelay:i*-.16+'s'}}/>)}<Portrait n={pic}/></div>
 <div className="wName"><button onClick={()=>dialog.current?.showModal()}><Portrait n={pic}/> اختر صورتك</button><input disabled={mode!=='setup'} aria-label="اسم اللاعب" placeholder="اسمك في الساحة" maxLength={16} value={name} onChange={e=>setName(e.target.value)}/></div>
 <dialog className="picker" ref={dialog}><h2>اختر شخصيتك</h2><div>{portraits.map((n,i)=><button key={i} aria-label={n} aria-pressed={i===pic} onClick={()=>{pick(i);dialog.current?.close()}}><Portrait n={i}/></button>)}</div><button onClick={()=>dialog.current?.close()}>إغلاق</button></dialog>
 <div className="skinTitle">اختر درع التنين <b>٦ دروع جديدة</b></div>
 <div className="palette">{skinColors.map((col,i)=><button key={col} aria-label={labels[i]} aria-pressed={col===color} onClick={()=>tint(col)}><span style={pattern(i)}/>{labels[i]}</button>)}</div>
 <button className="wGo" disabled={!name.trim()||mode!=='setup'} onClick={play}>{mode==='loading'?'نجهّز اللعبة…':mode==='joining'?'ندخل الساحة…':'العب الآن'}</button>
 <div className="dragonRules"><b>♛ التاج الذهبي · ١٠٠ نقطة</b>تاج واحد لكل الساحة. أول من يلمسه يكسبه وينتقل التاج لمكان بعيد.<b>◆ غنائم التنانين · ٢٠ ثانية</b>نقاط المهزوم تتوزّع على مساره. اجمع الجواهر البنفسجية قبل منافسيك. كل حياة تبدأ من الصفر، والغنائم للي كانوا أحياء وقت الإقصاء.</div>
 <p>وجّه بالماوس أو اسحب بإصبعك. اجمع الأكل ثم اضغط مطوّلًا على ⚡ للتسريع. كل نصف ثانية تستهلك نقطة، ومع التسريع يقصر ذيلك.</p>
 <p>⚠️ الاصطدام بالحواجز المضيئة ينهي لعبك حتى أثناء حماية البداية. 💎 ثلاث وجبات زرقاء تتجدّد على الخريطة، كل وجبة بـ١٥ نقطة والنجمة بـ٥ نقاط. تجنّب الاصطدام برأسك بجسم منافس. رأس برأس يخسر الاثنان.</p>
 <small>أفضل نتيجة على جهازك {best}  •  ٢٠ لاعبًا + لهيب</small>
 </div></div>}
 {live&&hero&&<div className="wHud">
 <div className="wStats"><b>⭐ {hero.score}　🎯 {hero.kills} <span className="humanCount" aria-label="عدد اللاعبين">👤 <bdi dir="ltr">{rank.filter(o=>!o.bot).length}/{capacity}</bdi></span></b><small>المركز {rank.findIndex(p=>p.id===hero.id)+1} من {rank.length} · <bdi dir="ltr">{ping?ping+' ms':'…'}</bdi></small></div>
 {call&&<div className="rankCall" role="status"><Portrait n={call.player.pic}/><span>🎙️ {call.player.name}<br/>{call.pos===1?'👑 في الصدارة':'↑ تقدّم للمركز '+call.pos}</span></div>}
 <div className="wRank">{rank.slice(0,3).map((w,i)=><div key={w.id} style={{color:colors[w.color]}}>{w.bot?<Badge i={w.pic}/>:<Portrait n={w.pic}/>}<bdi>{i===0?'👑 ':''}{w.name}</bdi> <strong>{w.score}</strong></div>)}</div>
 <div className={'dragonWatch level'+danger}>{dragons.map((n,i)=><span key={n} className={rank.some(o=>o.bot&&o.pic===i)?'':'out'}><Badge i={i}/></span>)}<b>{['لهيب','⚡ مطاردة','🔥 مطاردة شرسة'][danger]}</b></div>
 {loot>0&&<div className="trailLabel">◆ غنائم الساحة · {loot}</div>}
 {hero.shield>0&&<b className="safe">🛡️ بعد الحماية تقدر تجمع التاج والغنائم</b>}
 <div className="wBtns">{audioButton}<button onClick={leave}>خروج</button></div>
 <button aria-label={hero.score?'تسريع، رصيدك '+hero.score+' نقطة':'التسريع متوقف، اجمع الأكل'} aria-disabled={!hero.score} className={'turbo'+(hero.boost?' rushing':'')}
 style={{background:hero.score?'conic-gradient(#ffdf65 '+hero.energy+'%,#432854 0)':'#595676'}}
 onContextMenu={e=>e.preventDefault()} onPointerDown={e=>{
 if(!hero.score)return
 e.currentTarget.setPointerCapture(e.pointerId);control.current.boost=true;sound('launch')
 }} onLostPointerCapture={()=>control.current.boost=false} onPointerUp={()=>control.current.boost=false} onPointerCancel={()=>control.current.boost=false}>
 <span>⚡<small>{hero.score?'تسريع':'اجمع الأكل'}</small></span></button>
 </div>}
 {lost&&hero&&<div className="lost"><div><Portrait n={hero.pic}/><h1>محاولة حلوة يا {hero.name}!</h1><p>اصطدمت بـ {hero.dead}</p><h2>⭐ {hero.score} نقطة　🎯 {hero.kills} إقصاء</h2><p>أفضل نتيجة لك {best}</p><p className="restartRule">{hero.score>0?'نقاطك السابقة ما ترجع لك. ':''}تبدأ المحاولة الجديدة من الصفر.</p><button className="wGo" onClick={play}>العب مجددًا</button><button onClick={leave}>تغيير الشخصية واللون</button></div></div>}
 {notice&&<aside>{notice}</aside>}</div>
}
