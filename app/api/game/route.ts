import {presence} from './people'
import {env} from '../../../database'
type Seat={avatar?:number,name:string,key:string,points:number,pick:number}
type Room={rev:number,round:number,end:number,result:number,seats:(Seat|null)[]}
const blank=():Room=>({rev:0,round:0,end:0,result:-1,seats:[null,null]})
const hash=async(key:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key))),n=>n.toString(16).padStart(2,"0")).join("")
const reply=(v:unknown,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"private,no-store"}})
const seen=new Map<string,number>()
function begin(s:Room,now:number){
 s.round++;s.end=now+13000;s.result=-1
 for(const p of s.seats)if(p)p.pick=-1
}
function release(s:Room,i:number){
 s.seats[i]=null;s.end=0;s.result=-1
 for(const p of s.seats)if(p){p.points=0;p.pick=-1}
}
function finish(s:Room,now:number){
 const [a,b]=s.seats
 if(!a||!b||!s.end||s.result!==-1||((a.pick<0||b.pick<0)&&now<s.end))return
 const x=a.pick,y=b.pick
 s.result=x===y?(x<0?3:2):x<0?1:y<0?0:(x-y+3)%3===1?0:1
 if(s.result<2)s.seats[s.result]!.points++
}
export async function POST(req:Request){
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>24000)return reply({},400)
 const body=await req.json().catch(()=>null) as any
 if(!body||typeof body.token!=='string'||!/^[-a-f0-9]{36}$/.test(body.token))return reply({},400)
 const key=await hash(body.token),admin=typeof body.leader==='string'&&body.leader.length===64&&await hash(body.leader)===process.env.LEADER_HASH
 const db=env.DB!
 for(let i=0;i<6;i++){
 const old=await db.prepare('SELECT data FROM rooms WHERE id=1').first<string>('data')
 const s:Room=old?JSON.parse(old):blank(),now=Date.now()
 let me=s.seats.findIndex(p=>p?.key===key)
 const {op,value}=body
 const validAvatar=Number.isInteger(body.avatar)&&body.avatar>=0&&body.avatar<16
 if(['presence','signal','leave'].includes(op)){
 if(typeof body.tab!=='string'||!/^[-a-f0-9]{36}$/.test(body.tab))return reply({},400)
 const id=await hash('public-'+key+body.tab)
 if(body.room==='training')return reply(await presence(env.trainingDB,body,id,'viewer',''))
 if(body.room==='boom')return reply(await presence(env.bombDB,body,id,'viewer',''))
 return reply(await presence(db,body,id,admin?'leader':me>=0?'player':'viewer',s.seats[me]?.name||''))
 }
 finish(s,now)
 if(!s.end||s.result>=0){
  s.seats.forEach((p,i)=>{if(p&&now-(seen.get(p.key)??0)>30000)release(s,i)})
  me=s.seats.findIndex(p=>p?.key===key)
 }
 if(me>=0)seen.set(key,now)
 let error=''
 if(op!=='sync'&&body.round!==s.round)error='تغيّرت الجولة'
 else if(op==='join'){
 const name=typeof value==='string'?value.trim().replace(/ +/g,' '):'',free=s.seats.indexOf(null)
 if(admin||me>=0||free<0)error='لا يوجد مقعد متاح'
 else if(!/^[\p{L}\p{M}\p{N} ]{1,16}$/u.test(name)||!/[\p{L}\p{N}]/u.test(name))error='اكتب اسمًا بحروف أو أرقام حتى ١٦ خانة'
 else if(s.seats.some(p=>p?.name.toLowerCase()===name.toLowerCase()))error='الاسم مستخدم'
 else {
 s.seats[free]={avatar:validAvatar?body.avatar:12+free,name,key,points:0,pick:-1}
 if(s.seats.every(Boolean))begin(s,now)
 }
 }else if(op==='portrait'){
 if(me<0||!validAvatar||s.end&&s.result===-1)error='غيّر الصورة بين الجولات'
 else s.seats[me]!.avatar=body.avatar
 }else if(op==='play'){
 if(me<0||s.result!==-1||now<s.end-10000||now>=s.end||s.seats[me]!.pick!==-1||![0,1,2].includes(value))error='الاختيار غير متاح'
 else s.seats[me]!.pick=value
 }else if(op==='again'){
 if(me<0||!s.seats.every(Boolean)||s.result<0)error='الإعادة للاعبين بعد نهاية الجولة'
 else begin(s,now)
 }else if(op==='stand'){
 if(me<0||s.end&&s.result<0)error='انتظر نهاية الجولة'
 else release(s,me)
 }else if(op!=='sync'){
 if(!admin)error='لليدر فقط'
 else if(s.end&&s.result===-1)error='انتظر انتهاء الجولة'
 else if(op==='start'&&s.seats.every(Boolean)){
 begin(s,now)
 }else if(op==='kick'&&[0,1].includes(value)&&body.rev===s.rev){
 release(s,value)
 }else if(op==='reset'&&body.rev===s.rev){s.seats=[null,null];s.end=0;s.result=-1}
 else error='حدّث الصفحة وحاول مجددًا'
 }
 finish(s,now)
 if(JSON.stringify(s)!==(old??JSON.stringify(blank()))){
 s.rev++
 const data=JSON.stringify(s)
 const res=old?await db.prepare('UPDATE rooms SET data=? WHERE id=1 AND data=?').bind(data,old).run():await db.prepare('INSERT OR IGNORE INTO rooms(id,data) VALUES(1,?)').bind(data).run()
 if(!res.meta.changes)continue
 for(const k of seen.keys())if(!s.seats.some(p=>p?.key===k))seen.delete(k)
 if(op==='join'&&!error)seen.set(key,now)
 }
 return reply({admin,error,now,round:s.round,rev:s.rev,end:s.end,result:s.result,me:s.seats.findIndex(p=>p?.key===key),seats:s.seats.map((p,i)=>p&&({avatar:p.avatar??12+i,name:p.name,points:p.points,chosen:p.pick>=0,pick:s.result>=0?p.pick:null}))})
 }
 return reply({},503)
}
