import {score,warmScore} from './boomScore'
import {useState,useEffect,useRef} from 'react'
import Lounge from './Lounge'
import {Portrait,portraits} from './Portrait'
import './boom.css'
const powers=['⚡ اندفاع','❄️ تجميد','🛡️ درع','👻 اختفاء']
const suits=['ذهبي','جليدي','ملكي','ناري']
const color=['#ffd457','#56fffc','#e494ff','#ff7057']
function Face({p}:any){return <i className="bFace" style={{borderColor:color[p.suit],boxShadow:'0 0 13px '+color[p.suit]}}><Portrait n={p.pic}/><em>{['👑','💎','🪽','🔥'][p.suit]}</em></i>}
export default function Boom(){
 const [name,N]=useState(localStorage.wormName||localStorage.viewerName||''),[pic,P]=useState(4),[suit,S]=useState(0),[power,A]=useState(0)
 const [g,G]=useState<any>(),[err,E]=useState(''),[mute,M]=useState(false),[busy,B]=useState(false),[stick,J]=useState<any>()
 const sock=useRef<WebSocket>(),me=useRef(0),soundtrack=useRef<ReturnType<typeof score>>(),arena=useRef<HTMLDivElement>(null)
 const move=useRef({x:0,y:0}),last=useRef<any>({})
 const [music,Music]=useState(localStorage.boomMusic!=='off')
 function send(body:any){if(sock.current?.readyState===1)sock.current.send(JSON.stringify({path:'boom',body}))}
 useEffect(()=>{
 warmScore()
 document.title='قنبلة الغدر | عرش التحدّي'
 function close(){sock.current?.close()}
 window.addEventListener('pagehide',close)
 return()=>{close();window.removeEventListener('pagehide',close);soundtrack.current?.dispose()}
 },[])
 function join(watch:boolean){
 if(!name.trim()){E('اكتب اسمك أولًا');return}
 try{
 const audio=soundtrack.current??=score()
 audio.unlock();audio.mute(mute);audio.music(music)
 }catch{}
 sessionStorage.boomName=name.trim();B(true);E('')
 const ws=sock.current=new WebSocket(API.replace(/^http/,'ws')+'/ws')
 let reason='انقطع الاتصال، ادخل مجددًا'
 ws.onopen=()=>send({op:'join',name,pic,suit,power,watch})
 const timer=setInterval(()=>{if(last.current.phase==='play'&&last.current.alive)send(move.current)},60)
 ws.onclose=()=>{clearInterval(timer);soundtrack.current?.reset();B(false);G(null);E(reason);last.current={};J(null)}
 ws.onmessage=e=>{
 const s=JSON.parse(e.data)
 if(s.error){reason=s.error;ws.close();return}
 if(s.me){me.current=s.me;return}
 if(s.phase!=='play')move.current={x:0,y:0}
 last.current=s;G(s);soundtrack.current?.update(s,me.current)
 }
 }
 function control(e:any){
 if(!g.alive)return
 const r=arena.current!.getBoundingClientRect()
 const p=g.players.find((p:any)=>p.id===me.current)
 if(!p)return
 const x=e.clientX-r.left,y=e.clientY-r.top
 const dx=e.pointerType==='mouse'?x-r.width*(.5+p.x/1000):x-stick.x
 const dy=e.pointerType==='mouse'?y-r.height*(.5+p.y/1000):y-stick.y
 const d=Math.max(18,Math.hypot(dx,dy))
 move.current={x:dx/d,y:dy/d}
 }
 function stop(){move.current={x:0,y:0};J(null)}
 const play=g?.phase==='play',mine=g?.holder===me.current,h=g?.players.find((p:any)=>p.id===g.holder)
 const locked=g?.cool||mine&&power>1
 return <div className="boom">
 <div className="bNav"><a href="/lammah/">‹ عرش التحدّي</a><b>قنبلة الغدر</b><div className="bMixer">
 <button aria-label="الموسيقى" aria-pressed={music&&!mute} disabled={mute} onClick={()=>{
 soundtrack.current?.music(!music);Music(!music);localStorage.boomMusic=music?'off':'on'
 }}>♫</button>
 <button aria-label="صوت اللعبة" aria-pressed={!mute} onClick={()=>{soundtrack.current?.mute(!mute);M(!mute)}}>{mute?'🔇':'🔊'}</button></div></div>
 {!g?<div className="bSetup">
 <div className="bPoster"><div/><small>✦　ميدان البركان　✦</small><h1>قنبلة الغدر</h1><b>٣ – ٢٠ لاعبًا　✦　آخر ناجٍ يفوز</b></div>
 <div className="bPanel"><div className="bIdentity"><Face p={{pic,suit}}/><div><strong>{name.trim()||portraits[pic]}</strong><br/>{suits[suit]}　·　{powers[power]}</div></div>
 <label>اختر بطلك<input value={name} onChange={e=>N(e.target.value)} placeholder="اسمك" maxLength={14}/></label>
 <div className="bPics">{portraits.map((n,i)=><button key={i} aria-pressed={pic===i} onClick={()=>P(i)}><Portrait n={i}/></button>)}</div>
 <div className="bOptions">{suits.map((s,i)=><button key={s} aria-pressed={i===suit} onClick={()=>S(i)}>{['👑','💎','🪽','🔥'][i]} {s}</button>)}</div>
 <h3>قدرتك الخاصة</h3>
 <div className="bOptions">{powers.map((s,i)=><button key={s} aria-pressed={i===power} onClick={()=>A(i)}>{s}</button>)}</div>
 <p>{['انطلق بسرعة في اتجاه حركتك','جمّد المنافسين القريبين لثانية','احمِ نفسك من القنبلة والتجميد لثانيتين','اختفِ عن أعين خصومك لثانيتين'][power]} · تتجدد بعد ٨٫٥ ثوانٍ</p>
 <details className="bHow"><summary>كيف ألعب؟</summary>حرّك الماوس أو اسحب بإصبعك. المس خصمك لتمرير القنبلة قبل انفجارها المفاجئ. الدرع والاختفاء للهرب فقط.</details>
 {err&&<p role="alert">{err}</p>}
 <div className="bActions"><button disabled={busy} className="bGold" onClick={()=>join(false)}>{busy?'نتصل بالساحة…':'ادخل المعركة'}</button><button disabled={busy} onClick={()=>join(true)}>👁 شاهد</button></div>
 </div></div>:<>
 {!play?<div className="bRoom">
 {g.phase==='end'?<><div className="bRain" aria-hidden="true">{Array.from({length:38},(_,i)=><i key={i} style={{left:(i*37%100)+'%',animationDelay:(i%11)*.16+'s',background:color[i%4]}}/>)}</div><h1>🏆 منصة الأبطال</h1><div className="bPod">{g.podium.map((p:any,i:number)=><div key={i}><Face p={p}/><br/>{['🥇','🥈','🥉'][i]} {p.name}</div>)}</div><p>إعادة فتح التسجيل خلال {g.seconds}</p></>:<>
 {g.phase==='count'?<div className="bClock">استعدّوا<b key={g.seconds}>{g.seconds}</b></div>:<h1>ساحة الانتظار</h1>}
 <p>{g.remaining}/20　·　{g.remaining<3?'باقي '+(3-g.remaining)+' لبدء الجولة':'تبدأ الجولة تلقائيًا'}</p>
 <div className="bRoster">{g.players.map((p:any)=><span key={p.id}><Face p={p}/>{p.name}</span>)}</div>
 {!g.ready&&<button className="bGold" disabled={g.remaining>=20} onClick={()=>send({op:'ready'})}>{g.remaining>=20?'الساحة ممتلئة':'العب الجولة'}</button>}
 </>}
 <h3>✦ أبطال الأسبوع · عدد الانتصارات ✦</h3>
 {g.leaders.length?g.leaders.map((l:any,i:number)=><div key={i}>{i+1}　{l.name}　🏆 {l.points}</div>):'أول انتصار ينتظرك'}
 </div>:<div className={"bMatch danger"+g.heat}>
 <div className="bInfo"><strong>{!g.alive?'👁 تشاهد الآن':mine?'🔥 مرّرها بسرعة!':'اهرب من '+h?.name}</strong><span>❤️ {g.remaining}　👁 {g.count-g.remaining}</span></div>
 <div className="bPressure"><i/><strong>{g.heat===2?'احبس أنفاسك':g.heat===1?'الفتيل يشتعل':g.remaining===2?'المواجهة الأخيرة':'المطاردة'}</strong><i/></div>
 <div ref={arena} className={'bArena heat'+g.heat} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);const r=e.currentTarget.getBoundingClientRect();J({x:e.clientX-r.left,y:e.clientY-r.top});if(e.pointerType==='mouse')control(e)}}
 onPointerMove={e=>{if(stick||e.pointerType==='mouse')control(e)}} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}>
 {g.event&&<div className="bNotice" key={g.event.id}>{g.event.kind==='blast'?'💥 خرج '+g.event.name:'💣 القنبلة مع '+g.event.name}</div>}
 <div className="bRing"  style={{width:g.radius/5+'%'}}/>
 {g.players.map((p:any)=><div key={p.id} className={'bPawn '+(p.id===g.holder?'carrier ':'')+(p.id===me.current?'self':'')} style={{left:50+p.x/10+'%',top:50+p.y/10+'%'}}>
 <Face p={p}/><b>{p.id===me.current?'أنت':p.name}</b><span>{p.id===g.holder?<i className="bMiniBomb"/>:p.fx>=0?['⚡','❄️','🛡️','👻','🧊'][p.fx]:''}</span></div>)}
 {g.event?.kind==='blast'&&<div key={g.event.id} className="bBurst" style={{left:50+g.event.x/10+'%',top:50+g.event.y/10+'%'}}>💥{Array.from({length:24},(_,i)=><i key={i} style={{rotate:i*15+'deg'}}/>)}</div>}
 {stick&&<div className="bStick" style={{left:stick.x,top:stick.y}}/>}
 </div>
 {g.alive?<button className="bGold bSkill" onPointerDown={()=>send({...move.current,use:true})} disabled={!!locked} onClick={e=>{if(!e.detail)send({...move.current,use:true})}}>{powers[power]} {g.cool?g.cool+' ث':locked?'· بعد التمرير':''}</button>:<p>القنبلة مع {h?.name} · ترقّب الجولة التالية</p>}
 </div>}
 <details className="bChat"><summary>🎙️ صوت الساحة　·　{g.count} متصل</summary><Lounge viewer={false} revision={0} seats={[]}/></details>
 </>}
 </div>
}
