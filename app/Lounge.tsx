"use client"
import {Portrait} from './Portrait'
import {useEffect,useRef,useState} from 'react'
type Person={id:string,name:string,role:string,voice:string,mic:number}
const roles:Record<string,string>={leader:'الليدر',player:'لاعب',viewer:'مشاهد'}
function channel(update:(list:Person[],id:string)=>void,status:(msg:string|((s:string)=>string))=>void,refresh:()=>void){
 const tab=crypto.randomUUID()
 const peers=new Map<string,{pc:RTCPeerConnection,tx:RTCRtpTransceiver,audio:HTMLAudioElement}>()
 let voice='',stream:MediaStream|null=null,after=0,stop=false,timer=0,busy=false,again=false,requesting=false
 const bomb=location.pathname.includes('/boom/')
 const room=bomb?{room:sessionStorage.boomMode==='training'?'training':'boom',token:tab}:{}
 const nick=()=>bomb?(sessionStorage.boomName||''):localStorage.getItem('viewerName')||''
 async function api(op:string,extra={}){
 const r=await request(API+'/api/game',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op,tab,token:localStorage.playerId,leader:sessionStorage.host,voice,after,nick:nick(),mic:!!stream,...room,...extra}),signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error()
 return r.json()
 }
 function drop(k:string){const p=peers.get(k);if(p){peers.delete(k);p.pc.close();p.audio.srcObject=null}}
 function closeMic(){stream?.getTracks().forEach(t=>t.stop());stream=null;peers.forEach(p=>void p.tx.sender.replaceTrack(null).catch(()=>{}));refresh()}
 function exit(){voice='';after=0;closeMic();peers.forEach((_,k)=>drop(k));status('');refresh()}
 async function transmit(to:string,pc:RTCPeerConnection){
 await pc.setLocalDescription()
 if(pc.iceGatheringState!=='complete')await new Promise<void>(resolve=>{
 const wait=setTimeout(resolve,2500)
 pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(wait);resolve()}}})
 if(peers.get(to)?.pc===pc)await api('signal',{to,payload:pc.localDescription})
 }
 async function connect(k:string,offer?:RTCSessionDescriptionInit){
 const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'},{urls:'stun:stun.l.google.com:19302'}]})
 const audio=new Audio()
 audio.autoplay=true;audio.setAttribute('playsinline','')
 pc.ontrack=e=>{audio.srcObject=new MediaStream([e.track]);audio.play().catch(()=>status('اضغط تشغيل السماعات لسماع المحادثة'))}
 pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')status('تعذّر اتصال صوتي مباشر. أعد الدخول أو جرّب شبكة أخرى.');refresh()}
 if(offer)await pc.setRemoteDescription(offer)
 if(!voice||stop){pc.close();throw Error()}
 const tx=offer?pc.getTransceivers()[0]:pc.addTransceiver('audio',{direction:'sendrecv'})
 tx.direction='sendrecv'
 if(stream)await tx.sender.replaceTrack(stream.getAudioTracks()[0])
 peers.set(k,{pc,tx,audio})
 return pc
 }
 async function sync(){
 if(stop)return
 clearTimeout(timer)
 if(busy){again=true;return}
 busy=true
 const current=voice
 try{
 const a=await api('presence') as {people:Person[],id:string,voice:string,messages:{id:number,src:string,payload:string}[]}
 if(stop||current!==voice)return
 update(a.people,a.id);status(old=>old==='جارٍ إعادة الاتصال بالصالة…'?'':old)
 if(!voice)return
 const keys:string[]=a.people.map((p:Person)=>p.voice).filter((k:string)=>k&&k!==a.voice)
 peers.forEach((_,k)=>{if(!keys.includes(k))drop(k)})
 for(const k of keys)if(a.voice<k&&!peers.has(k)){
 const pc=await connect(k)
 transmit(k,pc).catch(()=>{if(peers.get(k)?.pc===pc)drop(k)})
 }
 for(const m of a.messages){
 if(current!==voice||stop)break
 after=m.id
 if(!keys.includes(m.src))continue
 const desc=JSON.parse(m.payload)
 if(desc.type==='offer'&&m.src<a.voice){
 drop(m.src)
 const pc=await connect(m.src,desc)
 void transmit(m.src,pc).catch(()=>status('تعذّر ربط الصوت'))
 }else if(desc.type==='answer'){
 const pc=peers.get(m.src)?.pc
 if(pc?.signalingState==='have-local-offer')await pc.setRemoteDescription(desc)
 }
 }
 }catch{if(!stop)status('جارٍ إعادة الاتصال بالصالة…')}
 finally{busy=false;if(!stop)timer=window.setTimeout(sync,again?10:voice?1200:3200);again=false}
 }
 function leave(){exit();leaveBeacon(API+'/api/game',new Blob([JSON.stringify({op:'leave',tab,token:localStorage.playerId,...room})],{type:'application/json'}))}
 return {sync,leave,destroy(){stop=true;clearTimeout(timer);exit()},
 joined:()=>!!voice,mic:()=>!!stream,count:()=>[...peers.values()].filter(p=>p.pc.connectionState==='connected').length,
 listen(){status('');peers.forEach(p=>p.audio.play().catch(()=>status('تحقق من سماح المتصفح بتشغيل الصوت')))},
 toggle(){if(voice)exit();else if(typeof RTCPeerConnection==='undefined'){status('متصفحك لا يدعم الصوت المباشر');return}else{voice=crypto.randomUUID();status('');refresh()}void sync()},
 async speak(){
 if(requesting||!voice)return
 if(stream){closeMic();void sync();return}
 const id=voice
 requesting=true
 try{const s=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
 if(stop||id!==voice){s.getTracks().forEach(t=>t.stop());return}
 stream=s;const track=s.getAudioTracks()[0];track.onended=()=>{if(stream===s){closeMic();void sync()}}
 await Promise.all([...peers.values()].map(p=>p.tx.sender.replaceTrack(track)))
 status('');refresh();void sync()
 }catch{closeMic();status('تعذّر فتح الميكروفون. تحقق من إذن المتصفح.')}finally{requesting=false}
 }}
}
export default function Lounge({viewer,revision,seats}:{viewer:boolean,revision:number,seats:({name:string,avatar?:number}|null)[]}){
 const [people,list]=useState<Person[]>([]),[id,setId]=useState(''),[message,status]=useState(''),[,draw]=useState(0),[editing,edit]=useState(false)
 const ref=useRef<ReturnType<typeof channel>|null>(null)
 useEffect(()=>{const room=channel((p,k)=>{list(p);setId(k)},status,()=>draw(v=>v+1));ref.current=room;room.sync()
 window.addEventListener('pagehide',room.leave);window.addEventListener('pageshow',room.sync)
 return()=>{window.removeEventListener('pagehide',room.leave);window.removeEventListener('pageshow',room.sync);room.destroy()}},[])
 useEffect(()=>{ref.current?.sync()},[revision])
 const r=ref.current
 return <section className="lounge">
 <div className="top"><b>🟢 المتصلون ({people.length})</b>{viewer&&<button onClick={()=>edit(!editing)}>اسم المشاهد</button>}</div>
 {editing&&viewer&&<form onSubmit={e=>{e.preventDefault();localStorage.viewerName=String(new FormData(e.currentTarget).get('nick')||'').trim();edit(false);r?.sync()}}><input name="nick" maxLength={16} placeholder="اسمك في الصالة" required/><button>حفظ</button></form>}
 <div className="crowd">{people.map(p=><div key={p.id}>{p.role==='player'&&<Portrait n={seats.find(s=>s?.name===p.name)?.avatar??12}/>}<b>{p.name}{id===p.id?' (أنت)':''}</b> <small>{roles[p.role]} {p.voice?(p.mic?'🎙️':'🎧'):''}</small></div>)}</div>
 <div className="sound">
 {!r?.joined()?<button className="go" onClick={()=>r?.toggle()}>🎧 دخول الصوت</button>:<>
 <button className={r.mic()?'hot':'go'} onClick={()=>r.speak()}>{r.mic()?'كتم المايك':'فتح المايك'}</button>
 <button onClick={()=>r.listen()}>تشغيل السماعات</button>
 <button onClick={()=>r.toggle()}>مغادرة الصوت</button></>}
 </div>
 <p>{r?.joined()?'اتصالات صوتية مباشرة: '+r.count()+' • '+(r.mic()?'المايك مفتوح للجميع':'المايك مغلق'):'الصوت مباشر بين الأجهزة. تدخل مستمعًا، وعند فتح المايك يسمعك كل من في الصوت.'}</p>
 {message&&<p role="status">{message}</p>}
 </section>
}
