import {houses,outer,extension,inJaw} from './lanes'
import BoomHelp from './BoomHelp'
import {score,warmScore} from './boomScore'
import {useState,useEffect,useRef} from 'react'
import Lounge from './Lounge'
import {Portrait,portraits} from './Portrait'
import './boom.css'
const powers=['⚡ اندفاع','❄️ تجميد','🛡️ درع','👻 اختفاء']
const suits=['شماغ وعقال','غترة وعقال','كاب كحلي','كاب أحمر']
const color=['#ffd457','#56fffc','#e494ff','#ff7057']
function Face({p}:any){return <i className="bFace" style={{borderColor:color[p.suit],boxShadow:'0 0 13px '+color[p.suit]}}><Portrait n={p.pic}/><em>{['🔴','⚪','🧢','🧢'][p.suit]}</em></i>}
declare const TOWN_URL:string
let town:Promise<any>|undefined
const loadTown=()=>town??=import(TOWN_URL)
export default function Boom(){
 const [flat,Flat]=useState(false),[wins,Wins]=useState<Record<number,number>>({})
 const yaw=useRef(0),canvas=useRef<HTMLCanvasElement>(null),overlay=useRef<HTMLCanvasElement>(null)
 const cameraDrag=useRef<{id:number,x:number}|null>(null)
 const steering=useRef<number|null>(null),manual=useRef(0)
 const flushMotion=useRef(()=>{})
 function walk(x:number,y:number){
 const a=steering.current??=yaw.current
 move.current={x:x*Math.cos(a)+y*Math.sin(a),y:y*Math.cos(a)-x*Math.sin(a)}
 if(thumb.current)flushMotion.current()
 }
 const mouse=useRef<{id:number,x:number,y:number}|null>(null)
 const ring=useRef<HTMLDivElement>(null)
 function drive(e:React.PointerEvent<HTMLCanvasElement>,start=false){
 const r=e.currentTarget.getBoundingClientRect()
 const x=e.clientX-r.left,y=e.clientY-r.top
 const reach=32
 if(start){
 // A press runs towards the cursor. Then let the stick follow long drags.
 const dx=x-r.width*.5,dy=y-r.height*.68,k=reach/Math.max(48,Math.hypot(dx,dy))
 mouse.current={id:e.pointerId,x:x-dx*k,y:y-dy*k}
 }
 const base=mouse.current
 if(!base||base.id!==e.pointerId)return
 const dx=x-base.x,dy=y-base.y,d=Math.hypot(dx,dy)
 const scale=Math.min(1,reach/(d||1))
 base.x=x-dx*scale;base.y=y-dy*scale
 const speed=Math.min(1,Math.max(0,d-2)/22)/(d||1)
 walk(dx*speed,dy*speed)
 if(ring.current){
 const el=ring.current
 el.hidden=false
 el.style.transform='translate3d('+base.x+'px,'+base.y+'px,0)'
 el.style.setProperty('--mx',dx*scale+'px')
 el.style.setProperty('--my',dy*scale+'px')
 }
 }
 const touchMode=useRef(false)
 const thumb=useRef<{id:number,x:number,y:number,left:number,top:number}|null>(null)
 function startThumb(e:React.PointerEvent,fromPad=false){
 if(thumb.current||!pad.current)return
 const r=pad.current.getBoundingClientRect()
 touchMode.current=true
 steering.current=yaw.current
 const left=r.left+r.width/2,top=r.top+r.height/2
 thumb.current={id:e.pointerId,left,top,x:fromPad?left:e.clientX,y:fromPad?top:e.clientY}
 slideThumb(e)
 }
 function slideThumb(e:React.PointerEvent){
 const t=thumb.current,el=pad.current
 if(!t||t.id!==e.pointerId||!el)return
 // Keep one origin throughout the gesture, even when the finger leaves the pad.
 const dx=e.clientX-t.x,dy=e.clientY-t.y,d=Math.hypot(dx,dy)
 const radius=el.offsetWidth*.26,k=Math.min(1,radius/(d||1))
 const speed=Math.max(0,Math.min(1,(d-4)/18))/(d||1)
 steering.current=yaw.current
 walk(dx*speed,dy*speed)
 el.style.transform='translate3d('+(t.x-t.left)+'px,'+(t.y-t.top)+'px,0)'
 el.style.setProperty('--dx',dx*k+'px')
 el.style.setProperty('--dy',dy*k+'px')
 }
 function release(e:React.PointerEvent){
 if(cameraDrag.current?.id===e.pointerId)cameraDrag.current=null
 if(mouse.current?.id===e.pointerId||thumb.current?.id===e.pointerId)stop()
 }
 function endPad(e:React.PointerEvent){
 if(!flat&&e.pointerType==='touch')release(e)
 else stop()
 }
 function turn(e:any){
 const drag=cameraDrag.current
 if(!drag||drag.id!==e.pointerId)return
 manual.current=performance.now()+1450
 const delta=-(e.clientX-drag.x)*(touchMode.current ? .006 : .008)
 yaw.current+=delta
 if(thumb.current&&steering.current!==null){
 steering.current+=delta
 const {x,y}=move.current
 move.current={x:x*Math.cos(delta)+y*Math.sin(delta),y:y*Math.cos(delta)-x*Math.sin(delta)}
 }
 drag.x=e.clientX
 }

 const [name,N]=useState(localStorage.wormName||localStorage.viewerName||''),[pic,P]=useState(4),[suit,S]=useState(0),[power,A]=useState(0)
 const [g,G]=useState<any>(),[err,E]=useState(''),[mute,M]=useState(false),[busy,B]=useState(false),[stick,J]=useState<any>()
 const [bots,setBots]=useState(false)
 const replay=useRef(false),[queued,Q]=useState(false)
 function queue(v:boolean){replay.current=v;Q(v)}
 const pad=useRef<HTMLDivElement>(null)
 function steer(e:any){
 const el=e.currentTarget,r=el.getBoundingClientRect()
 const dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2
 const d=Math.max(r.width*.29,Math.hypot(dx,dy))
 walk(dx/d,dy/d)
 el.style.setProperty('--dx',dx/d*55+'%')
 el.style.setProperty('--dy',dy/d*55+'%')
 }
 const sock=useRef<WebSocket>(),me=useRef(0),soundtrack=useRef<ReturnType<typeof score>>(),arena=useRef<HTMLDivElement>(null)
 const move=useRef({x:0,y:0}),last=useRef<any>({})
 const [music,Music]=useState(localStorage.boomMusic!=='off')
 function send(body:any){if(sock.current?.readyState===1)sock.current.send(JSON.stringify({path:'boom',body}))}
 useEffect(()=>{
 const art=new Image()
 let attempts=0,retry=0
 art.onerror=()=>{
 if(++attempts<=3)retry=window.setTimeout(()=>{art.src='/lammah/avatars.jpg?retry='+attempts},400*attempts)
 }
 art.onload=()=>{if(attempts)document.documentElement.style.setProperty('--boom-faces','url("'+art.src+'")')}
 art.src='/lammah/avatars.jpg'
 warmScore()
 loadTown().catch(()=>Flat(true))
 document.title='قنبلة الغدر | عرش التحدّي'
 function close(){sock.current?.close()}
 window.addEventListener('pagehide',close)
 return()=>{clearTimeout(retry);art.onerror=art.onload=null;close();window.removeEventListener('pagehide',close);soundtrack.current?.dispose()}
 },[])
 function join(watch:boolean){
 if(!name.trim()){E('اكتب اسمك أولًا');return}
 try{
 const audio=soundtrack.current??=score()
 audio.unlock();audio.mute(mute);audio.music(music)
 }catch{}
 Wins({})
 sessionStorage.boomMode=bots?'training':'classic'
 sessionStorage.boomName=name.trim();B(true);E('')
 const ws=sock.current=new WebSocket(API.replace(/^http/,'ws')+'/ws')
 let reason='انقطع الاتصال، ادخل مجددًا'
 ws.onopen=()=>send({op:'join',bots,name,pic,suit,power,watch})
 let sent={x:0,y:0},when=0
 const flush=()=>{
 if(ws!==sock.current)return
 if(last.current.phase!=='play'||!last.current.alive)return
 const v=move.current,now=performance.now()
 if(now-when<34)return
 if(v.x===sent.x&&v.y===sent.y&&now-when<480)return
 send(v);sent=v;when=now
 }
 flushMotion.current=flush
 const timer=setInterval(flush,35)
 ws.onclose=()=>{stop();queue(false);clearInterval(timer);soundtrack.current?.reset();B(false);G(null);E(reason);last.current={};J(null)}
 ws.onmessage=e=>{
 const s=JSON.parse(e.data)
 if(s.error){reason=s.error;ws.close();return}
 if(s.me){me.current=s.me;return}
 if(s.phase!=='play'||!s.alive){
 if(last.current.alive)stop()
 if(replay.current&&(s.phase==='wait'||s.phase==='count')){
 queue(false);if(!s.ready&&s.humans<20)send({op:'ready'})
 }
 }
 if(s.phase==='end'&&last.current.phase!=='end'&&s.event?.kind==='win'){
 const winner=s.podium[0]?.id
 if(winner!=null)Wins(prev=>({...prev,[winner]:(prev[winner]||0)+1}))
 }
 if(last.current.phase!==s.phase)window.scrollTo(0,0)
 last.current=s;G(s);soundtrack.current?.update(s,me.current)
 }
 }
 function control(e:any){
 if(!g.alive)return
 const r=arena.current!.getBoundingClientRect()
 const p=g.players.find((p:any)=>p.id===me.current)
 if(!p)return
 const x=e.clientX-r.left,y=e.clientY-r.top
 const dx=e.pointerType==='mouse'?x-r.width*(.5+p.x/(outer*2.1)):x-stick.x
 const dy=e.pointerType==='mouse'?y-r.height*(.5+(p.y+extension/2)/((outer+extension/2)*2.1)):y-stick.y
 const d=Math.max(18,Math.hypot(dx,dy))
 walk(dx/d,dy/d)
 }
 function aim(){
 const self=g.players.find((p:any)=>p.id===me.current)
 if(!self)return
 const distance=(q:any)=>Math.hypot(q.x-self.x,q.y-self.y)
 const target=mine?g.players.filter((q:any)=>q!==self).sort((a:any,b:any)=>distance(a)-distance(b))[0]:h
 if(!target)return
 manual.current=performance.now()+1150
 const old=yaw.current
 yaw.current=Math.atan2(self.x-target.x,self.y-target.y)
 steering.current=yaw.current
 const {x,y}=move.current
 walk(x*Math.cos(old)-y*Math.sin(old),x*Math.sin(old)+y*Math.cos(old))
 }
 function stop(){
 thumb.current=null
 pad.current?.style.removeProperty("transform")
 mouse.current=null
 if(ring.current)ring.current.hidden=true
 steering.current=null;pad.current?.style.removeProperty("--dx");pad.current?.style.removeProperty("--dy");move.current={x:0,y:0};flushMotion.current();J(null)}
 useEffect(()=>{
 function reset(){cameraDrag.current=null;stop()}
 window.addEventListener('blur',reset)
 window.addEventListener('orientationchange',reset)
 return()=>{window.removeEventListener('blur',reset);window.removeEventListener('orientationchange',reset)}
 },[])
 const play=g?.phase==='play',mine=g?.holder===me.current,h=g?.players.find((p:any)=>p.id===g.holder)
 useEffect(()=>{
 if(!play||flat){yaw.current=0;return}
 let closed=false,release:(()=>void)|undefined
 loadTown().then(mod=>{
 if(!closed)release=mod.mount(canvas.current,overlay.current,last,me,yaw,manual,touchMode)
 }).catch(()=>{if(!closed)Flat(true)})
 return()=>{closed=true;release?.();cameraDrag.current=null}
 },[play,flat])
 const mannequin=useRef<HTMLCanvasElement>(null),viewer=useRef<any>(null),choice=useRef({pic,suit})
 const setup=!g
 useEffect(()=>{
 choice.current={pic,suit}
 viewer.current?.show(pic,suit)
 },[pic,suit])
 useEffect(()=>{
 if(!setup||flat)return
 let closed=false
 loadTown().then(mod=>{
 if(closed)return
 viewer.current=mod.wardrobe(mannequin.current)
 viewer.current.show(choice.current.pic,choice.current.suit)
 }).catch(()=>{})
 return()=>{closed=true;viewer.current?.dispose();viewer.current=null}
 },[setup,flat])
 const here=g?.players?.find((p:any)=>p.id===me.current)||h
 const jaw=inJaw(here?.y??0)
 const locked=g?.cool||mine&&power>1
 return <div className={play&&!flat?"boom inBattle inTown":play?"boom inBattle":"boom"}>
 {g&&<div className="townScore">🏆 {wins[me.current]||0}　·　{play?'باقي '+g.remaining:'انتصاراتك'}</div>}
 <div className="bNav"><a href="/lammah/">‹ عرش التحدّي</a><b>قنبلة الغدر</b><div className="bMixer">
 {play&&document.fullscreenEnabled&&<button className="expandTown" aria-label="ملء الشاشة" onClick={()=>{
 const change=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 change.catch(()=>{})
 }}>⛶</button>}
 <button aria-label="الموسيقى" aria-pressed={music&&!mute} disabled={mute} onClick={()=>{
 soundtrack.current?.music(!music);Music(!music);localStorage.boomMusic=music?'off':'on'
 }}>♫</button>
 <button aria-label="صوت اللعبة" aria-pressed={!mute} onClick={()=>{soundtrack.current?.mute(!mute);M(!mute)}}>{mute?'🔇':'🔊'}</button></div></div>
 {!g?<div className="bSetup">
 <div className="bPoster"><div/><small>✦　المزاحمية · جو　✦</small><h1>قنبلة الغدر</h1><b>{bots?'١ – ٢٠ لاعبًا + ٣ بوتات':'٣ – ٢٠ لاعبًا'}　✦　آخر ناجٍ يفوز</b></div>
 <div className="bPanel"><div className="bIdentity fitting">{!flat&&<canvas aria-label="معاينة الزي" ref={mannequin}/>}<Face p={{pic,suit}}/><div><strong>{name.trim()||portraits[pic]}</strong><br/>{suits[suit]}<small>{['ثوب أبيض','ثوب عاجي','ثوب كحلي','هودي أحمر'][suit]}</small>{!flat&&<small>↔ اسحب المجسّم لتدويره</small>}</div></div>
 <label>اختر بطلك<input value={name} onChange={e=>N(e.target.value)} placeholder="اسمك" maxLength={14}/></label>
 <div className="bPics">{portraits.map((n,i)=><button key={i} aria-pressed={pic===i} onClick={()=>P(i)}><Portrait n={i}/></button>)}</div>
 <div className="bOptions bSuits">{suits.map((s,i)=><button key={s} aria-pressed={i===suit} onClick={()=>S(i)}>{s}</button>)}</div>
 <h3>قدرتك الخاصة</h3>
 <div className="bOptions">{powers.map((s,i)=><button key={s} aria-pressed={i===power} onClick={()=>A(i)}>{s}</button>)}</div>
 <p>{['انطلق بسرعة في اتجاه حركتك','جمّد المنافسين القريبين لثانية','احمِ نفسك من القنبلة والتجميد لثانيتين','اختفِ عن أعين خصومك لثانيتين'][power]} · تتجدد بعد ٨٫٥ ثوانٍ</p>
 <BoomHelp/>
 {err&&<p role="alert">{err}</p>}
 <label className="botToggle">
 <input type="checkbox" checked={bots} disabled={busy} onChange={e=>setBots(e.target.checked)}/>
 <span>صالة تدريب مع ٣ بوتات<small>{bots?'صقر · نورة · برق — تقدر تلعب لحالك':'تقدر تضيف البوتات في ساحة الانتظار'}</small></span>
 <div>{[5,1,13].map(i=><Portrait key={i} n={i}/>)}</div>
 </label>
 <div className="bActions"><button disabled={busy} className="bGold" onClick={()=>join(false)}>{busy?'نتصل بالساحة…':'ادخل المعركة'}</button><button disabled={busy} onClick={()=>join(true)}>👁 شاهد</button></div>
 </div></div>:<>
 {!play?<div className="bRoom">
 {g.phase==='end'?<><div className="bRain" aria-hidden="true">{Array.from({length:38},(_,i)=><i key={i} style={{left:(i*37%100)+'%',animationDelay:(i%11)*.16+'s',background:color[i%4]}}/>)}</div><h1>🏆 منصة الأبطال</h1><div className="bPod">{g.podium.map((p:any,i:number)=><div key={i}><Face p={p}/><br/>{['🥇','🥈','🥉'][i]} {p.id<0?'🤖 ':''}{p.name}<br/>🏆 {wins[p.id]||0}</div>)}</div><p>إعادة فتح التسجيل خلال {g.seconds}</p></>:<>
 {g.phase==='count'?<div className="bClock">استعدّوا<b key={g.seconds}>{g.seconds}</b></div>:<h1>ساحة الانتظار</h1>}
 <p>{g.humans}/20 {g.hasBots?" + ٣ بوتات":""}　·　{g.hasBots&&!g.humans?'بانتظار لاعب':g.remaining<3?'باقي '+(3-g.remaining)+' لبدء الجولة':'تبدأ الجولة تلقائيًا'}</p>
 {g.ready&&!g.hasBots&&<button className="bGold addTrio" onClick={()=>send({op:'addBots'})}>🤖 إضافة ٣ بوتات<small>صقر · نورة · برق</small></button>}
 <div className="bRoster">{g.players.map((p:any)=><span key={p.id}><Face p={p}/>{p.id<0?'🤖 ':''}{p.name}</span>)}</div>
 {!g.ready&&<button className="bGold" disabled={g.humans>=20} onClick={()=>send({op:'ready'})}>{g.humans>=20?'الساحة ممتلئة':'العب الجولة'}</button>}
 </>}
 {g.hasBots?<p>جولة مع البوتات · لا تُحتسب في الترتيب الأسبوعي</p>:<>
 <h3>✦ أبطال الأسبوع · عدد الانتصارات ✦</h3>
 {g.leaders.length?g.leaders.map((l:any,i:number)=><div key={i}>{i+1}　{l.name}　🏆 {l.points}</div>):'أول انتصار ينتظرك'}</>}
 </div>:<div className={"bMatch danger"+g.heat+(g.remaining>10?" packed":"")}>
 <div className="bInfo"><strong>{!g.alive?'👁 تشاهد الآن':mine?'🔥 مرّرها بسرعة!':'اهرب من '+h?.name}</strong><span>❤️ {g.remaining}　👁 {g.count-g.humans}</span></div>
 <div className="bPressure"><i/><strong>{g.heat===2?'احبس أنفاسك':g.heat===1?'الفتيل يشتعل':g.remaining===2?'المواجهة الأخيرة':'المطاردة'}</strong><i/></div>
 {!flat?<div className="townView">
 <canvas ref={canvas} onContextMenu={e=>e.preventDefault()} onPointerDown={e=>{
 e.currentTarget.setPointerCapture(e.pointerId)
 touchMode.current=e.pointerType==='touch'
 if(e.pointerType==='mouse'&&e.button===0){
 if(g.alive)drive(e,true)
 }else if(e.pointerType==='touch'&&g.alive&&e.clientX<innerWidth*.5&&!thumb.current){
 startThumb(e)
 }else if(!cameraDrag.current)cameraDrag.current={id:e.pointerId,x:e.clientX}
 }} onPointerMove={e=>{
 if(thumb.current?.id===e.pointerId)slideThumb(e)
 else if(cameraDrag.current?.id===e.pointerId)turn(e)
 else if(mouse.current?.id===e.pointerId){
 if(e.buttons&1)drive(e)
 else stop()
 }
 }} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}/>
 <canvas ref={overlay}/>
 <div className="mouseGuide" hidden ref={ring} aria-hidden="true"/>
 {g.alive&&<button className="townJump" aria-label="قفز" onPointerDown={()=>send({...move.current,jump:true})} onClick={e=>{if(!e.detail)send({...move.current,jump:true})}}>↑</button>}
 {g.alive&&<button className="townAim" onClick={aim}>◎ وجّهني</button>}
 <div className="townArea" key={String(jaw)}>{jaw?'جو · النفود':'المزاحمية'}</div>
 <div className="townStart">GO!<small>المزاحمية</small></div>
 {g.event&&g.event.kind!=="fuse"&&<div className="townEvent" key={g.event.id}>{g.event.kind==='blast'?'💥 خرج '+g.event.name:'💣 القنبلة مع '+g.event.name}</div>}
 </div>:<div ref={arena} className={'bArena heat'+g.heat} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);const r=e.currentTarget.getBoundingClientRect();J({x:e.clientX-r.left,y:e.clientY-r.top});if(e.pointerType==='mouse')control(e)}}
 onPointerMove={e=>{if(stick||e.pointerType==='mouse')control(e)}} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}>
 {g.event&&<div className="bNotice" key={g.event.id}>{g.event.kind==='blast'?'💥 خرج '+g.event.name:'💣 القنبلة مع '+g.event.name}</div>}
 {houses.map((b,i)=><div className="laneBlock" key={i} style={{left:50+b.x*50/(outer*1.05)+'%',top:50+(b.y+extension/2)*50/((outer+extension/2)*1.05)+'%'}}/>)}
 <div className="bRing"  style={{width:100*g.radius/(outer*1.05)+'%'}}/>
 {g.players.map((p:any)=><div key={p.id} className={'bPawn '+(p.id===g.holder?'carrier ':'')+(p.id===me.current?'self':'')} style={{left:50+p.x*50/(outer*1.05)+'%',top:50+(p.y+extension/2)*50/((outer+extension/2)*1.05)+'%'}}>
 <Face p={p}/><b>{p.id===me.current?'أنت':p.id<0?'🤖 '+p.name:p.name}</b><span>{p.id===g.holder?<i className="bMiniBomb"/>:p.fx>=0?['⚡','❄️','🛡️','👻','🧊'][p.fx]:''}</span></div>)}
 {g.event?.kind==='blast'&&<div key={g.event.id} className="bBurst" style={{left:50+g.event.x*50/(outer*1.05)+'%',top:50+(g.event.y+extension/2)*50/((outer+extension/2)*1.05)+'%'}}>💥{Array.from({length:24},(_,i)=><i key={i} style={{rotate:i*15+'deg'}}/>)}</div>}
 {stick&&<div className="bStick" style={{left:stick.x,top:stick.y}}/>}
 </div>}
 </div>}
 <div className="bDock">
 {bots&&!play&&<a className="botExit" href="/lammah/boom/">تغيير الصالة</a>}
 {play&&g.alive?<><button className="bGold bSkill" onPointerDown={()=>send({...move.current,use:true})} disabled={!!locked} onClick={e=>{if(!e.detail)send({...move.current,use:true})}}>{powers[power]} {g.cool?g.cool+' ث':locked?'· بعد التمرير':''}</button>
 <div className="bPad" aria-label="عصا التحكم" ref={pad}
 onPointerDown={e=>{
 e.currentTarget.setPointerCapture(e.pointerId)
 touchMode.current=e.pointerType==='touch'
 if(!flat&&touchMode.current)startThumb(e,true)
 else steer(e)
 }}
 onPointerMove={e=>{
 if(!e.currentTarget.hasPointerCapture(e.pointerId))return
 if(!flat&&e.pointerType==='touch')slideThumb(e)
 else steer(e)
 }}
 onLostPointerCapture={endPad} onPointerUp={endPad} onPointerCancel={endPad}><i/></div></>
 :play||g.phase==='end'?<button className="bGold bReplay" aria-pressed={queued} onClick={()=>queue(!queued)}>{queued?'✓ جاهز للتالية · إلغاء':'↻ إعادة الجولة'}</button>:<BoomHelp/>}
 <details className="bChat"><summary>🎙️ الصوت · {g.count} متصل</summary><Lounge viewer={false} revision={0} seats={[]}/></details></div>
 </>}
 </div>
}
