import {axis,advance,clear,detour,height,hedges,hits,inner,outer} from './app/lanes'
import {DatabaseSync} from 'node:sqlite'
import type {WebSocket} from 'ws'
const db=new DatabaseSync(process.env.LAMMAH_SOCKET?'/ipc/boom-week.sqlite':':memory:')
db.exec('CREATE TABLE IF NOT EXISTS wins(week INTEGER,name TEXT,points INTEGER,PRIMARY KEY(week,name))')
const week=()=>Math.floor((Date.now()+3*3600000+4*86400000)/604800000)
const top=()=>db.prepare('SELECT name,points FROM wins WHERE week=? ORDER BY points DESC,name LIMIT 10').all(week())
type Player={jump?:number,frozen?:number,id:number,name:string,pic:number,suit:number,x:number,y:number,dx:number,dy:number,alive:boolean,ready:boolean,power:number,until:number,cool:number}
function room(training:boolean){
const trio:Player[]=['صقر','نورة','برق'].map((name,i)=>({
 id:-1-i,name,pic:[5,1,13][i],suit:[3,2,1][i],power:i,x:0,y:0,dx:0,dy:0,alive:false,ready:true,until:0,cool:0
}))
let bots=training?trio:[]
const clients=new Map<WebSocket,Player>()
let uid=0, phase='wait',deadline=0,holder=0,lock=0,start=0,radius=outer,total=0,serial=0
let podium:Player[]=[],event:any=null,leaders=top()
const humans=()=>Array.from(clients.values())
const all=()=>humans().concat(bots)
const live=()=>all().filter(p=>p.alive)
const pick=(a:Player[])=>a[Math.floor(Math.random()*a.length)]
function announce(kind:string,p:Player){event={kind,id:++serial,name:p.name,x:p.x,y:p.y}}
function fuse(p:Player,t:number){
 holder=p.id;deadline=t+30_000+Math.random()*5_000;lock=t+600
 p.until=0;announce('fuse',p)
}
function enter(p:Player){
 if(phase==='play'||phase==='end'||humans().filter(q=>q.ready).length>=20)return
 p.ready=true
}
function receive(ws:WebSocket,b:any){
 let p=clients.get(ws)
 if(!p){
 if(b.op!=='join'||typeof b.name!=='string'||!/^([\p{L}\p{M}\p{N} ]){1,14}$/u.test(b.name.trim())||humans().some(q=>q.name===b.name.trim())){
 ws.send(JSON.stringify({error:'اختر اسمًا مختلفًا من ١ إلى ١٤ حرفًا'}));return}
 const valid=(n:number,m:number)=>Number.isInteger(n)&&n>=0&&n<m?n:0
 p={id:++uid,name:b.name.trim(),pic:valid(b.pic,16),suit:valid(b.suit,4),power:valid(b.power,4),x:0,y:0,dx:0,dy:0,alive:false,ready:false,until:0,cool:0}
 clients.set(ws,p)
 ws.once('close',()=>clients.delete(ws))
 if(!b.watch)enter(p)
 ws.send(JSON.stringify({me:p.id,leaders:leaders=top()}))
 return
 }
 if(b.op==='addBots'&&p.ready&&!bots.length&&(phase==='wait'||phase==='count')){
 bots=trio
 if(phase==='count')deadline=Date.now()+5000
 return
 }
 if(b.op==='ready')enter(p)
 if(!p.alive||phase!=='play')return
 const now=Date.now()
 if(Number.isFinite(b.x)&&Number.isFinite(b.y)){
 const d=Math.max(1,Math.hypot(b.x,b.y))
 p.dx=b.x/d;p.dy=b.y/d
 }
 if(b.jump===true&&!(p.frozen>now)&&now-(p.jump||0)>=1050)p.jump=now
 if(b.use)ability(p,now)
}
function ability(p:Player,now:number){
 if(now>=p.cool){
 if(holder===p.id&&p.power>=2)return
 p.cool=now+8500
 p.until=now+[340,1300,1900,2000][p.power]
 if(p.power===1)for(const q of live())if(q!==p&&clear(p,q)&&Math.hypot(q.x-p.x,q.y-p.y)<225&&!(q.power===2&&q.until>now))q.frozen=now+1200
 }
}
function steer(bot:Player,a:Player[],t:number){
 const chasing=bot.id===holder
 const range=(p:Player)=>Math.hypot(p.x-bot.x,p.y-bot.y)
 const target=chasing?a.filter(p=>p!==bot&&!(p.power>=2&&p.until>t)).sort((p,q)=>range(p)-range(q))[0]:a.find(p=>p.id===holder)
 if(!target){bot.dx=bot.dy=0;return}
 const d=range(target),lead=chasing?Math.min(34,d*.16):0
 let x=target.x+target.dx*lead-bot.x,y=target.y+target.dy*lead-bot.y
 if(!chasing){
 const turn=bot.id===-2?-1:1
 const side=.45+Math.max(0,Math.hypot(bot.x,bot.y-axis(bot.y))/radius-.65)*3
 const bias=Math.hypot(bot.x,bot.y-axis(bot.y))>radius*.8?.76:.14
 const scale=Math.max(1,d)
 ;[x,y]=[(-x-y*side*turn)/scale-bias*bot.x/radius,(-y+x*side*turn)/scale-bias*(bot.y-axis(bot.y))/radius]
 }
 const route=detour(bot,x,y)
 x=route.x;y=route.y
 const len=Math.hypot(x,y)||1
 if(t-(bot.jump||0)>1050&&!(bot.frozen>t)&&hedges.some(box=>hits(bot,{x:bot.x+65*x/len,y:bot.y+65*y/len},box,12)))bot.jump=t
 bot.dx=x/len;bot.dy=y/len
 if(bot.power===0&&(chasing?d>140:d<125)||bot.power===1&&d<165||bot.power===2&&!chasing&&d<135)ability(bot,t)
}
function finish(a:Player[]){
 phase='end';deadline=Date.now()+7500;holder=0
 if(a.length){
 const p=a[0];podium.unshift(p);announce('win',p)
 if(bots.length)return
 try{
 db.prepare('DELETE FROM wins WHERE week<>?').run(week())
 db.prepare('INSERT INTO wins VALUES(?,?,1) ON CONFLICT(week,name) DO UPDATE SET points=points+1').run(week(),p.name)
 leaders=top()
 }catch{console.warn('weekly score unavailable')}
 }
}
let last=Date.now(),frame=0
function tick(t=Date.now()){
 const dt=Math.min(80,Math.max(0,t-last))/1000;last=t
 if(!clients.size||(bots.length&&!humans().some(p=>p.ready))){bots.forEach(p=>p.alive=false);if(!training)bots=[];phase='wait';event=null;podium=[];holder=0;if(!clients.size)return}
 if(phase==='end'&&t>=deadline){phase='wait';if(!training)bots=[];for(const p of humans()){p.alive=false;p.ready=false}}
 const ready=humans().filter(p=>p.ready)
 if(ready.length)ready.push(...bots)
 if(phase==='wait'&&ready.length>=3){phase='count';deadline=t+5000;event=null;podium=[]}
 if(phase==='count'){
 if(ready.length<3)phase='wait'
 else if(t>=deadline){
 phase='play';start=t;radius=outer;total=ready.length
 ready.forEach((p,i)=>{const a=i*2*Math.PI/total
 Object.assign(p,{jump:0,x:320*Math.cos(a),y:320*Math.sin(a),alive:true,until:0,cool:0,frozen:0,dx:0,dy:0})})
 fuse(pick(ready),t)
 }}
 if(phase==='play'){
 const a=live()
 if(a.length<=1)finish(a)
 else{
 radius=Math.max(inner,outer-128*(1-a.length/total)-.002*(t-start))
 for(const bot of bots)if(bot.alive&&frame%4===0)steer(bot,a,t)
 for(const p of a){
 const v=(p.frozen>t?0:p.power===0&&p.until>t?720:p.id===holder?285:213)*dt
 advance(p,p.dx*v,p.dy*v,radius,height(p.jump,t))
 }
 const h=a.find(p=>p.id===holder)
 if(!h)fuse(pick(a),t)
 else if(t>=deadline){
 h.alive=false;podium.unshift(h)
 if(a.length===2)finish(live())
 else{fuse(pick(live()),t);announce('blast',h)}
 }else if(t>=lock){
 const q=a.find(p=>p!==h&&!(p.power>=2&&p.until>t)&&Math.hypot(p.x-h.x,p.y-h.y)<63&&clear(h,p))
 if(q){holder=q.id;lock=t+1050;announce('pass',q)}
 }
 }}
 if(++frame%2&&phase==='play'||phase!=='play'&&frame%6)return
 const playing=phase==='play'
 const players=(playing?live():ready).map(p=>({
 id:p.id,name:p.name,pic:p.pic,suit:p.suit,x:Math.round(p.x),y:Math.round(p.y),
 z:Math.round(height(p.jump,t)),
 fx:p.frozen>t?4:p.until>t?p.power:-1
 }))
 const base={training,hasBots:bots.length>0,humans:humans().filter(p=>playing?p.alive:p.ready).length,phase,holder,radius,players,event,count:clients.size,heat:playing?(deadline-t<1700?2:deadline-t<3800?1:0):0,
 seconds:playing?0:Math.max(0,Math.ceil((deadline-t)/1000)),podium:phase==='end'?podium.slice(0,3).map(({id,name,pic,suit})=>({id,name,pic,suit})):undefined,leaders:playing?undefined:leaders}
 for(const [ws,p] of clients)if(ws.readyState===1&&ws.bufferedAmount<32768){
 const view=playing?players.filter(q=>q.id===p.id||q.fx!==3):players
 ws.send(JSON.stringify({...base,players:view,remaining:players.length,alive:p.alive,ready:p.ready,cool:Math.max(0,Math.ceil((p.cool-t)/1000))}))
 }
}
return {receive,tick}
}
const classic=room(false),practice=room(true)
const rooms=new WeakMap<WebSocket,typeof classic>()
export function boom(ws:WebSocket,b:any){
 if(!rooms.has(ws))rooms.set(ws,b.bots===true?practice:classic)
 rooms.get(ws)!.receive(ws,b)
}
export function step(t=Date.now()){classic.tick(t);practice.tick(t)}
setInterval(step,25).unref()
