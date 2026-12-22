"use client"
import {useState,useEffect,useRef} from 'react'
import {portraits,Portrait} from './Portrait'
import Effects,{Sparks} from './Effects'
import Lounge from './Lounge'
const moves=['حجرة','ورقة','مقص'],icons=['✊','✋','✌️']
type Game={seats:({avatar:number,name:string,chosen:boolean,pick:number|null,points:number}|null)[],me:number,admin:boolean,rev:number,round:number,end:number,result:number,now:number,error:string}
export default function Page(){
 const [g,set]=useState<Game>(),[name,rename]=useState(''),[msg,notify]=useState(''),[busy,lock]=useState(false),[offline,lost]=useState(false),[left,tick]=useState(10)
 const [avatar,pickAvatar]=useState(4)
 const picker=useRef<HTMLDialogElement>(null),buttons=useRef<HTMLDivElement>(null)
 const data=useRef<Game|null>(null),token=useRef(''),leader=useRef(''),until=useRef(0),note=useRef(0)
 function tell(s:string){notify(s);clearTimeout(note.current);note.current=window.setTimeout(()=>notify(''),3300)}
 async function send(op='sync',value?:unknown,picture=avatar){
 const t=performance.now()
 if(op!=='sync')lock(true)
 try{
 const r=await request(API+'/api/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,value,avatar:picture,token:token.current,leader:leader.current,round:data.current?.round,rev:data.current?.rev}),signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error()
 const a:Game=await r.json()
 if(!a.seats)throw Error()
 if(a.rev<(data.current?.rev??0)&&a.now<=(data.current?.now??0))return
 lost(false)
 if(a.error)tell(a.error)
 if(a.rev!==data.current?.rev){data.current=a;set(a)}
 until.current=t+(performance.now()-t)/2+a.end-a.now
 tick(Math.max(0,Math.min(13,Math.ceil((until.current-performance.now())/1000))))
 }catch{lost(true)}finally{if(op!=='sync')lock(false)}
 }
 useEffect(()=>{
 const saved=Number(localStorage.getItem('lammaAvatar')??4)
 if(Number.isInteger(saved)&&saved>=0&&saved<16)pickAvatar(saved)
 for(const src of ['/lammah/avatars.jpg','/lammah/stadium.jpg','/lammah/champion.jpg']){const img=new Image();img.src=src}
 const k=location.hash.match(/^#leader=([0-9a-f]{64})$/)
 if(k){sessionStorage.setItem('host',k[1]);history.replaceState(null,'','/lammah/duel/')}
 leader.current=sessionStorage.getItem('host')||''
 token.current=localStorage.getItem('playerId')||crypto.randomUUID()
 localStorage.setItem('playerId',token.current)
 let stop=false,timeout=0
 async function poll(){await send();if(!stop)timeout=window.setTimeout(poll,document.hidden?4500:data.current?.end&&data.current.result<0?450:1350)}
 poll()
 const refresh=()=>void send()
 window.addEventListener("roundChange",refresh)
 const timer=setInterval(()=>tick(Math.max(0,Math.min(13,Math.ceil((until.current-performance.now())/1000)))),90)
 return()=>{stop=true;window.removeEventListener("roundChange",refresh);clearTimeout(timeout);clearInterval(timer)}
 },[])
 const full=g?.seats.every(Boolean),live=!!g?.end&&g.result<0,done=!!g&&g.result>=0,me=g&&g.me>=0?g.seats[g.me]:null
 const preparing=live&&left>10
 const choosing=!!me&&live&&!preparing&&!me.chosen&&left>0
 useEffect(()=>{
 if(live||full&&!me)picker.current?.close()
 if(choosing)buttons.current?.scrollIntoView({block:'nearest',behavior:'instant'})
 },[live,full,choosing,!!me])
 const winner=done&&g.result<2?g.seats[g.result]:null
 const title=!g?'جارٍ الاتصال…':done?g.result<2?'فاز '+g.seats[g.result]?.name:g.result===2?'تعادل!':'خسر الاثنان':preparing?String(left-10):live?left+' ث':'حجرة ورقة مقص'
 const caption=done?g?.seats.some(s=>s?.pick===-1)?'انتهى الوقت':'كُشفت الحركات':preparing?'استعدّ للمواجهة':live?me?.chosen?'تم تثبيت اختيارك':me?'اختر الآن':'الوقت المتبقي':full?'استعدّ':'لاعبان  •  ١٠ ثوانٍ'
 async function copy(url:string){try{await navigator.clipboard.writeText(url);tell('تم نسخ الرابط')}catch{prompt('انسخ الرابط',url)}}
 return <main><header><strong><a className="gateBack" href="/lammah/">‹ الألعاب</a></strong><div>{g&&<Effects winner={done&&g.result<2?g.seats[g.result]?.name||'':''} round={g.round} result={g.result} live={live} left={left} chosen={!!me?.chosen}/>}<span className="mode">{g?.admin?'♛ الليدر':me?'لاعب':full?'مشاهد':'زائر'}</span><button onClick={()=>copy(location.origin+'/lammah/duel/')}>نسخ رابط الجمهور</button></div></header>
 <a className="wormLink" href="/lammah/worms/">🐉 ساحة التنين <span>العب الآن</span></a>
 <section className={'hero '+(live?'combat':done&&g.result<2?'crown':'')+(live&&left<=3?' urgent':'')+(preparing?' faceoff':'')}>
 {done&&<Sparks key={g.round} win={g.result<2}/>}
 {preparing&&<div className="clash" key={left} aria-hidden="true"/>}
 {live&&!preparing&&<div className="fuse" style={{transform:'scaleX('+left/10+')'}}/>}
 {winner?<div className="victor" key={g?.round} role="status">
 <div className="medal"><Portrait n={winner.avatar}/><span aria-hidden>👑</span></div>
 <h1>{title}</h1><strong>★ بطل الجولة {g?.round} ★</strong>
 </div>:<>
 {[0,1].map(i=>{const player=g?.seats[i];return <div key={i} className={'fighter side'+i}>
 {player?<><Portrait n={player.avatar}/><bdi>{player.name}</bdi></>:<span className="vacant">؟</span>}</div>})}
 <article><small>{g?.round?'الجولة '+g.round:'ساحة التحدّي'}</small><h1 className={live?'time':''} key={title}>{title}</h1><b>{caption}</b></article></>}</section>
 <section className={done?"duel reveal":"duel"}>{[0,1].map(i=>{const s=g?.seats[i];return <div className={'seat p'+i+(done&&g?.result===i?' win':'')} key={i}><div className="avatar">{s?<Portrait n={s.avatar}/>:<span className="emptySeat">؟</span>}{done&&s&&s.pick!=null&&<span className="revealHand">{icons[s.pick]||'⌛'}</span>}</div><div className="name"><b>{s?.name||'مقعد شاغر'}</b><small>{s?done?moves[s.pick!]||'لم يختر':preparing?'جاهز':live?s.chosen?'🔒 تم الاختيار':'يفكّر…':g?.me===i?'أنت':'جاهز':'بانتظار لاعب'}</small></div><em>{s?.points??0}</em></div>})}<i>VS</i></section>
 {g&&<section className="controls">
 {!g.admin&&!live&&(me||!full)&&<button className="editPic" onClick={()=>picker.current?.showModal()}><Portrait n={me?.avatar??avatar}/>{me?'تغيير صورتي':'اختر صورتك'} <span>✎</span></button>}
 <dialog ref={picker} className="picker" aria-label="اختر شخصيتك"><h2>اختر شخصيتك</h2>
 <div>{portraits.map((label,i)=><button aria-label={label} key={i} aria-pressed={(me?.avatar??avatar)===i} onClick={()=>{
 picker.current?.close();pickAvatar(i);localStorage.setItem('lammaAvatar',String(i));if(me)void send('portrait',null,i)
 }}><Portrait n={i}/></button>)}</div><button onClick={()=>picker.current?.close()}>إغلاق</button></dialog>
 {g.admin?<><h2>لوحة الليدر</h2><button disabled={busy} onClick={()=>{sessionStorage.removeItem('host');location.reload()}}>الدخول كلاعب</button> <button className="go" disabled={live||!full||busy} onClick={()=>send('start')}>{live?'الجولة جارية':done?'جولة جديدة':'ابدأ الجولة'}</button>
 <div className="manage">{g.seats.map((s,i)=>s&&<button key={i} disabled={live||busy} onClick={()=>confirm('إخلاء مقعد '+s.name+' وتصفير النقاط؟')&&send('kick',i)}>إخراج {s.name}</button>)}
 <button disabled={live||busy} onClick={()=>confirm('إخلاء المقعدين وتصفير النقاط؟')&&send('reset')}>إعادة ضبط</button>
 <button onClick={()=>copy(location.origin+'/lammah/#leader='+leader.current)}>نسخ رابط الليدر الخاص</button></div></>:me?<h2 aria-live="polite" className={choosing?'actNow':''}>{preparing?'تبدأ المواجهة بعد '+(left-10):live?me.chosen?'اختيارك محفوظ وسرّي':'دورك الآن! اضغط على حركة':done?'جاهز لجولة ثانية؟':'أهلًا '+me.name+'، بانتظار المنافس'}</h2>:full?<h2>أنت تشاهد المواجهة</h2>:<form onSubmit={e=>{e.preventDefault();send('join',name)}}><input placeholder="اكتب اسمك للّعب" aria-label="اسم اللاعب" value={name} maxLength={16} onChange={e=>rename(e.target.value)}/><button className="go" disabled={!name.trim()||busy}>انضم للعب</button></form>}
 {me&&!live&&<div className="duelActions">
 {done&&<button className="go rematch" disabled={busy} onClick={()=>send('again')}>↻ العب مجددًا</button>}
 <button disabled={busy} onClick={()=>send('stand')}>ترك المقعد</button>
 </div>}
 {!done&&(!full||me)&&!g.admin&&<div ref={buttons} className={'moves'+(choosing?' choose':'')}>{moves.map((m,i)=><button key={m} disabled={!choosing||busy} onClick={()=>send('play',i)}><span>{icons[i]}</span>{m}</button>)}</div>}
 <p>{!full?'أول لاعبين يسجّلون تبدأ مواجهتهم تلقائيًا. باقي الحضور يشاهدون.':done&&me?'أي لاعب يقدر يبدأ جولة ثانية مع الاحتفاظ بالنتيجة.':full&&!me&&!g.admin?'المقعدان محجوزان. تظهر النتيجة للجميع في نفس الوقت.':'تنكشف الحركات بعد اختيار الاثنين أو انتهاء الوقت. من لا يختار يخسر.'}</p></section>}
 {g&&<Lounge seats={g.seats} viewer={!g.admin&&!me} revision={g.rev}/>}
 {(offline||msg)&&<aside role="status">{offline?'انقطع الاتصال، نحاول مجددًا…':msg}</aside>}</main>
}
