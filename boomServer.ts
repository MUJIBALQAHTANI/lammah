import {DatabaseSync} from 'node:sqlite'
import type {WebSocket} from 'ws'
const db=new DatabaseSync(process.env.LAMMAH_SOCKET?'/ipc/boom-week.sqlite':':memory:')
db.exec('CREATE TABLE IF NOT EXISTS wins(week INTEGER,name TEXT,points INTEGER,PRIMARY KEY(week,name))')
const week=()=>Math.floor((Date.now()+3*3600000+4*86400000)/604800000)
const top=()=>db.prepare('SELECT name,points FROM wins WHERE week=? ORDER BY points DESC,name LIMIT 10').all(week())
type Player={frozen?:number,id:number,name:string,pic:number,suit:number,x:number,y:number,dx:number,dy:number,alive:boolean,ready:boolean,power:number,until:number,cool:number}
const clients=new Map<WebSocket,Player>()
let uid=0, phase='wait',deadline=0,holder=0,lock=0,start=0,radius=435,total=0,serial=0
let podium:Player[]=[],event:any=null,leaders=top()
const all=()=>Array.from(clients.values())
const live=()=>all().filter(p=>p.alive)
const pick=(a:Player[])=>a[Math.floor(Math.random()*a.length)]
function announce(kind:string,p:Player){event={kind,id:++serial,name:p.name,x:p.x,y:p.y}}
function fuse(p:Player,t:number){
 holder=p.id;deadline=t+6500+Math.random()*6500;lock=t+600
 p.until=0;announce('fuse',p)
}
function enter(p:Player){
 if(phase==='play'||phase==='end'||all().filter(q=>q.ready).length>=20)return
 p.ready=true
}
export function boom(ws:WebSocket,b:any){
 let p=clients.get(ws)
 if(!p){
 if(b.op!=='join'||typeof b.name!=='string'||!/^([\p{L}\p{M}\p{N} ]){1,14}$/u.test(b.name.trim())||all().some(q=>q.name===b.name.trim())){
 ws.send(JSON.stringify({error:'اختر اسمًا مختلفًا من ١ إلى ١٤ حرفًا'}));return}
 const valid=(n:number,m:number)=>Number.isInteger(n)&&n>=0&&n<m?n:0
 p={id:++uid,name:b.name.trim(),pic:valid(b.pic,16),suit:valid(b.suit,4),power:valid(b.power,4),x:0,y:0,dx:0,dy:0,alive:false,ready:false,until:0,cool:0}
 clients.set(ws,p)
 ws.once('close',()=>clients.delete(ws))
 if(!b.watch)enter(p)
 ws.send(JSON.stringify({me:p.id,leaders:leaders=top()}))
 return
 }
 if(b.op==='ready')enter(p)
 if(!p.alive||phase!=='play')return
 const now=Date.now()
 if(Number.isFinite(b.x)&&Number.isFinite(b.y)){
 const d=Math.max(1,Math.hypot(b.x,b.y))
 p.dx=b.x/d;p.dy=b.y/d
 }
 if(b.use&&now>=p.cool){
 if(holder===p.id&&p.power>=2)return
 p.cool=now+8500
 p.until=now+[340,1300,1900,2000][p.power]
 if(p.power===1)for(const q of live())if(q!==p&&Math.hypot(q.x-p.x,q.y-p.y)<225&&!(q.power===2&&q.until>now))q.frozen=now+1200
 }
}
function finish(a:Player[]){
 phase='end';deadline=Date.now()+7500;holder=0
 if(a.length){
 const p=a[0];podium.unshift(p);announce('win',p)
 try{
 db.prepare('DELETE FROM wins WHERE week<>?').run(week())
 db.prepare('INSERT INTO wins VALUES(?,?,1) ON CONFLICT(week,name) DO UPDATE SET points=points+1').run(week(),p.name)
 leaders=top()
 }catch{console.warn('weekly score unavailable')}
 }
}
let last=Date.now(),frame=0
export function step(t=Date.now()){
 const dt=Math.min(80,Math.max(0,t-last))/1000;last=t
 if(!clients.size){phase='wait';event=null;podium=[];holder=0;return}
 if(phase==='end'&&t>=deadline){phase='wait';for(const p of all()){p.alive=false;p.ready=false}}
 const ready=all().filter(p=>p.ready)
 if(phase==='wait'&&ready.length>=3){phase='count';deadline=t+5000;event=null;podium=[]}
 if(phase==='count'){
 if(ready.length<3)phase='wait'
 else if(t>=deadline){
 phase='play';start=t;radius=435;total=ready.length
 ready.forEach((p,i)=>{const a=i*2*Math.PI/total
 Object.assign(p,{x:320*Math.cos(a),y:320*Math.sin(a),alive:true,until:0,cool:0,frozen:0,dx:0,dy:0})})
 fuse(pick(ready),t)
 }}
 if(phase==='play'){
 const a=live()
 if(a.length<=1)finish(a)
 else{
 radius=Math.max(155,435-210*(1-a.length/total)-.00085*(t-start))
 for(const p of a){
 const v=(p.frozen>t?0:p.power===0&&p.until>t?720:p.id===holder?285:213)*dt
 p.x+=p.dx*v;p.y+=p.dy*v
 const k=Math.max(1,Math.hypot(p.x,p.y)/radius);p.x/=k;p.y/=k
 }
 const h=a.find(p=>p.id===holder)
 if(!h)fuse(pick(a),t)
 else if(t>=deadline){
 h.alive=false;podium.unshift(h)
 if(a.length===2)finish(live())
 else{fuse(pick(live()),t);announce('blast',h)}
 }else if(t>=lock){
 const q=a.find(p=>p!==h&&!(p.power>=2&&p.until>t)&&Math.hypot(p.x-h.x,p.y-h.y)<63)
 if(q){holder=q.id;lock=t+1050;announce('pass',q)}
 }
 }}
 if(++frame%2&&phase==='play'||phase!=='play'&&frame%6)return
 const playing=phase==='play'
 const players=all().filter(p=>playing?p.alive:p.ready).map(p=>({
 id:p.id,name:p.name,pic:p.pic,suit:p.suit,x:Math.round(p.x),y:Math.round(p.y),
 fx:p.frozen>t?4:p.until>t?p.power:-1
 }))
 const base={phase,holder,radius,players,event,count:clients.size,heat:playing?(deadline-t<1700?2:deadline-t<3800?1:0):0,
 seconds:playing?0:Math.max(0,Math.ceil((deadline-t)/1000)),podium:phase==='end'?podium.slice(0,3).map(({name,pic,suit})=>({name,pic,suit})):undefined,leaders:playing?undefined:leaders}
 for(const [ws,p] of clients)if(ws.readyState===1&&ws.bufferedAmount<32768){
 const view=playing?players.filter(q=>q.id===p.id||q.fx!==3):players
 ws.send(JSON.stringify({...base,players:view,remaining:players.length,alive:p.alive,ready:p.ready,cool:Math.max(0,Math.ceil((p.cool-t)/1000))}))
 }
}
setInterval(step,25).unref()
