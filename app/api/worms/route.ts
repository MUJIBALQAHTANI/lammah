import {createHash} from "node:crypto"
import {capacity,colors,seed,simulate,spawn,World,stock,dragons,owners,prizes} from '../../worms/engine'
const respond=(data:any,status=200)=>({data,status})
function snapshot(s:World,id:string,compact:boolean,blue=false,dawn=false){
 const self=s.worms.find(w=>w.id===id)
 const loot=self?prizes(s,self):[]
 // Older renderers only have ten color sprites.
 const worms=s.worms.filter(o=>!o.dead||o.id===id).map(w=>!dawn&&w.color>=10?{...w,color:[4,6,0,2,1,3][w.color-10]}:w)
 const shared={id,at:s.at,royal:s.royal,crowns:self?.crowns}
 const rewards=dawn&&compact
 ? {drops:loot.length?loot.flatMap(g=>[g.point[0]*4096+g.point[1],g.value]):undefined}
 : {loot:loot.length?loot:undefined}
 if(!compact)return respond({...shared,...rewards,food:s.food,worms})
 // Keep the head and tail exact. Sample the body at 24-unit intervals for display only.
 return respond({...shared,...rewards,age:Math.max(0,Date.now()-s.at),food:s.food.map(([x,y,n])=>(x*4096+y)*8+(n===7&&!blue?6:n)),worms:worms.map(w=>{
 const path:number[]=[]
 for(let j=0;j<w.path.length;j+=3)path.push(Math.round(w.path[j][0])*4096+Math.round(w.path[j][1]))
 const end=w.path[w.path.length-1]
 return {...w,seen:undefined,angle:+w.angle.toFixed(3),aim:+w.aim.toFixed(3),length:w.path.length,path,tail:Math.round(end[0])*4096+Math.round(end[1])}
 })})
}
// Single-process authoritative arena. No await between simulation and snapshot.
let arena:World|undefined
const orders=new Map<string,number>()
export function dispatch(b:any){
 if(!b||typeof b.token!=='string'||!/^[-a-f0-9]{36}$/.test(b.token)||!['join','move','leave'].includes(b.op))return respond({},400)
 if(b.compact&&b.map!==2&&b.op!=='leave')return respond({error:'تحدّثت الخريطة، حدّث الصفحة للدخول'},409)
 const id=createHash('sha256').update('worm:'+b.token).digest('hex').slice(0,24)
 const now=Date.now(),s=arena??=seed(now)
 const move=b.op==='move',seq=Number.isSafeInteger(b.seq)?b.seq:0
 if(!move||s.at+40<=now){
 simulate(s,now)
 for(const k of orders.keys())if(!s.worms.some(w=>w.id===k))orders.delete(k)
 }
 let w=s.worms.find(o=>o.id===id)
 if(b.op==='join'&&(!w||w.dead)){
 const name=typeof b.name==='string'?b.name.trim().replace(/ +/g,' '):''
 if(!/^[\p{L}\p{M}\p{N} ]{1,16}$/u.test(name)||!/[\p{L}\p{N}]/u.test(name)||!Number.isInteger(b.pic)||b.pic<0||b.pic>15||!Number.isInteger(b.color)||!colors[b.color])return respond({error:'اكتب اسمًا بحروف أو أرقام واختر شخصيتك'},400)
 if(dragons.includes(name)||s.worms.some(o=>!o.dead&&o.name===name))return respond({error:'الاسم مستخدم، اختر اسمًا آخر'},409)
 if(s.worms.filter(o=>!o.bot&&!o.dead).length>=capacity)return respond({error:'الساحة ممتلئة (٢٠ لاعبًا)، جرّب بعد قليل'},409)
 s.worms=s.worms.filter(o=>o.id!==id)
 w=spawn(s,id,name,b.pic,b.color)
 if(typeof b.recovery==='string'&&/^[-a-f0-9]{36}$/.test(b.recovery)){
 const owner=createHash('sha256').update('recover:'+b.recovery).digest('hex')
 owners.set(w,owner)
 }
 s.worms.push(w);orders.set(id,0)
 }
 if(!w)return respond({error:'انتهى الاتصال، ارجع للساحة'},410)
 if(b.op==='leave')s.worms=s.worms.filter(o=>o.id!==id)
 else if(!move&&!w.dead)w.seen=now
 if(move&&!w.dead&&seq>=(orders.get(id)??0)){
 orders.set(id,seq);w.seen=now
 if(Number.isFinite(b.angle)&&Math.abs(b.angle)<=Math.PI)w.aim=b.angle
 w.boost=b.boost===true&&w.score>0
 }
 stock(s)
 return snapshot(s,id,b.compact,b.blue,b.dawn===true)
}
export async function POST(req:Request){
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>1200)return new Response(null,{status:400})
 const {data,status}=dispatch(await req.json().catch(()=>null))
 return Response.json(data,{status})
}
