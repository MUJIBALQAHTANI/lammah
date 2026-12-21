import {env,waitUntil} from '../../../database'
import {colors,seed,simulate,spawn,World} from '../../worms/engine'
const respond=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private,no-store'}})
type Command={angle:number|null,boost:boolean,at:number,seq:number}
function snapshot(s:World,id:string,compact:boolean,blue=false){
 const worms=s.worms.filter(o=>!o.bot&&(!o.dead||o.id===id))
 if(!compact)return respond({id,at:s.at,food:s.food,worms})
 // Keep the head and tail exact. Sample the body at 24-unit intervals for display only.
 return respond({id,at:s.at,age:Math.max(0,Date.now()-s.at),food:s.food.map(([x,y,n])=>(x*2048+y)*8+(n===7&&!blue?6:n)),worms:worms.map(w=>{
 const path:number[]=[]
 for(let j=0;j<w.path.length;j+=3)path.push(Math.round(w.path[j][0])*2048+Math.round(w.path[j][1]))
 const end=w.path[w.path.length-1]
 return {...w,seen:undefined,angle:+w.angle.toFixed(3),aim:+w.aim.toFixed(3),length:w.path.length,path,tail:Math.round(end[0])*2048+Math.round(end[1])}
 })})
}
export async function POST(req:Request){
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>1200)return respond({},400)
 const b=await req.json().catch(()=>null) as any
 if(!b||typeof b.token!=='string'||!/^[-a-f0-9]{36}$/.test(b.token)||!['join','move','leave'].includes(b.op))return respond({},400)
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('worm:'+b.token))
 const id=Array.from(new Uint8Array(hash).slice(0,12),v=>v.toString(16).padStart(2,'0')).join('')
 const db=env.DB!
 const move=b.op==='move',seq=Number.isSafeInteger(b.seq)?b.seq:0
 const command:Command={angle:Number.isFinite(b.angle)&&Math.abs(b.angle)<=Math.PI?b.angle:null,boost:b.boost===true,at:Date.now(),seq}
 const key='$."'+id+'"'
 const read=db.prepare('SELECT data FROM rooms WHERE id=2')
 for(let tries=0;tries<6;tries++){
 // Each browser owns one input slot. Simultaneous moves survive a lost world CAS.
 const submit=move?db.prepare(`UPDATE rooms SET data=json_set(data,?,json(?)) WHERE id=3 AND json_type(data,?) IS NOT NULL AND coalesce(json_extract(data,?),0)<=?`).bind(key,JSON.stringify(command),key,key+'.seq',seq):null
 const [a,c]=await db.batch<{data:string}>([read,db.prepare("SELECT data FROM rooms WHERE id=3"),...(submit?[submit]:[])])
 const old=a.results[0]?.data
 const now=Date.now(),s:World=old?JSON.parse(old):seed(now)
 const age=now-s.at,score=s.worms.find(o=>o.id===id)?.score
 const commands:Record<string,Command>=JSON.parse(c.results[0]?.data||'{}')
 const registered=!!commands[id]
 if(move&&commands[id]&&seq>=commands[id].seq)commands[id]=command
 if(move&&!commands[id]&&s.worms.some(o=>o.id===id))commands[id]=command
 if(move&&!s.worms.some(o=>o.id===id))return respond({error:'انتهى الاتصال، ارجع للساحة'},410)
 const stale=s.worms.some(o=>o.bot||!commands[o.id])
 if(move&&registered&&!stale&&old&&now-s.at<72)return snapshot(s,id,b.compact,b.blue)
 for(const o of s.worms){
 const input=commands[o.id]
 if(!input||o.dead||o.bot||input.at<o.seen)continue
 o.seen=input.at
 if(input.angle!==null)o.aim=input.angle
 o.boost=input.boost&&o.energy>2
 }
 simulate(s,now)
 let w=s.worms.find(o=>o.id===id)
 if(b.op==='join'&&(!w||w.dead)){
 const name=typeof b.name==='string'?b.name.trim().replace(/ +/g,' '):''
 if(!/^[\p{L}\p{M}\p{N} ]{1,16}$/u.test(name)||!/[\p{L}\p{N}]/u.test(name)||!Number.isInteger(b.pic)||b.pic<0||b.pic>15||!Number.isInteger(b.color)||!colors[b.color])return respond({error:'اكتب اسمًا بحروف أو أرقام واختر شخصيتك'},400)
 if(s.worms.some(o=>!o.dead&&o.name===name))return respond({error:'الاسم مستخدم، اختر اسمًا آخر'},409)
 if(s.worms.filter(o=>!o.bot&&!o.dead).length>=8)return respond({error:'الساحة ممتلئة، جرّب بعد قليل'},409)
 s.worms=s.worms.filter(o=>o.id!==id)
 w=spawn(s,id,name,b.pic,b.color)
 s.worms.push(w)
 }
 if(!w)return respond({error:'انتهى الاتصال، ارجع للساحة'},410)
 if(b.op==='leave')s.worms=s.worms.filter(o=>o.id!==id)
 else if(!move&&!w.dead)w.seen=now
 const data=JSON.stringify(s)
 const save=old?db.prepare('UPDATE rooms SET data=? WHERE id=2 AND data=?').bind(data,old):db.prepare('INSERT OR IGNORE INTO rooms(id,data) VALUES(2,?)').bind(data)
 // The input is already durable. Return a committed frame while the next tick
 // competes for the world lock. Force synchronous catch-up on stale frames.
 if(move&&registered&&!stale&&old&&b.compact&&age<330&&!w.dead&&score===w.score){
 waitUntil(save.run())
 return snapshot(JSON.parse(old),id,true)
 }
 const batch=[save]
 if(!move||stale||!registered){
 // Rebuild active slots on membership changes without clobbering concurrent input.
 batch.push(db.prepare(`INSERT INTO rooms(id,data) SELECT 3,coalesce((SELECT json_group_object(json_extract(j.value,'$.id'),json(coalesce(json_extract(r.data,'$."'||json_extract(j.value,'$.id')||'"'),?))) FROM rooms AS g,json_each(g.data,'$.worms') AS j LEFT JOIN rooms AS r ON r.id=3 WHERE g.id=2 AND json_extract(j.value,'$.bot')=0),'{}') WHERE EXISTS(SELECT 1 FROM rooms WHERE id=2 AND data=?) ON CONFLICT(id) DO UPDATE SET data=excluded.data`).bind(JSON.stringify({...command,angle:null,boost:false,seq:0}),data))
 }
 batch.push(read)
 const results=await db.batch<{data:string}>(batch)
 if(results[0].meta.changes)return snapshot(s,id,b.compact,b.blue)
 if(move){
 const latest:World=JSON.parse(results[results.length-1].results[0].data)
 if(latest.worms.some(o=>o.id===id))return snapshot(latest,id,b.compact,b.blue)
 return respond({error:'انتهى الاتصال، ارجع للساحة'},410)
 }
 }
 return respond({error:'الساحة مشغولة'},503)
}
