import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('20 slots, spectator, shield, dash, pass, hidden timer and winner',t=>{
 const dir=mkdtempSync(join(tmpdir(),'lammah-boom-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const outfile=join(dir,'game.cjs')
 buildSync({entryPoints:['boomServer.ts'],bundle:true,outfile,platform:'node'})
 const {boom,step}=createRequire(import.meta.url)(outfile)
 let now=Date.now()
 t.mock.method(Date,'now',()=>now)
 t.mock.method(Math,'random',()=>0)
 const players=Array.from({length:21},(_,i)=>{
 const ws=Object.assign(new EventEmitter(),{readyState:1,bufferedAmount:0,send(x){this.frame=JSON.parse(x)}})
 boom(ws,{op:'join',name:'test'+i,power:i===1?2:0})
 return ws
 })
 function run(n){for(let i=0;i<n;i++){now+=25;step(now)}}
 run(202)
 const state=()=>players[20].frame
 assert.equal(state().remaining,20);assert.equal(state().alive,false)
 assert.equal(state().holder,1);assert(!('deadline' in state()))
 boom(players[1],{use:true});boom(players[0],{x:-.156,y:.988,use:true})
 run(6);assert.equal(state().holder,1);assert.equal(state().players[1].fx,2)
 boom(players[0],{x:0,y:0})
 run(80);assert.equal(state().holder,2)
 // Tick 201 starts the fuse. Passing it must not restart the countdown.
 run(1112);assert.equal(state().remaining,20);assert.equal(state().heat,2)
 run(2);assert.equal(state().remaining,19);assert.equal(state().heat,0)
 for(let i=2;i<19;i++)players[i].emit('close')
 run(1206)
 assert.equal(state().phase,'end')
 assert.equal(state().podium.length,3)
 assert.equal(state().leaders[0].points,1)
 players.forEach(p=>p.emit('close'))
})

test('optional trio is isolated, moves and survives replay without duplicate bots',t=>{
 const dir=mkdtempSync(join(tmpdir(),'lammah-boom-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const outfile=join(dir,'game.cjs')
 buildSync({entryPoints:['boomServer.ts'],bundle:true,outfile,platform:'node'})
 const {boom,step}=createRequire(import.meta.url)(outfile)
 let now=Date.now()
 t.mock.method(Date,'now',()=>now)
 function run(n){for(let i=0;i<n;i++){now+=25;step(now)}}
 function connectPlayer(name,bots,watch=false){
 const ws=Object.assign(new EventEmitter(),{readyState:1,bufferedAmount:0,send(x){this.frame=JSON.parse(x)}})
 boom(ws,{op:'join',name,bots,watch})
 return ws
 }
 const viewer=connectPlayer('ريان',true,true),classic=connectPlayer('نايف',false)
 run(12);assert.equal(viewer.frame.remaining,0)
 const p=connectPlayer('نايف',true)
 run(12)
 assert.equal(p.frame.phase,'count');assert.equal(p.frame.remaining,4)
 assert.equal(p.frame.humans,1);assert.equal(p.frame.count,2)
 assert.equal(classic.frame.remaining,1);assert.equal(classic.frame.phase,'wait')
 const bots=()=>p.frame.players.filter(q=>q.id<0)
 assert.deepEqual(bots().map(q=>q.name),['صقر','نورة','برق'])
 assert.equal(new Set(bots().map(q=>q.pic)).size,3)
 run(198);const before=bots();run(8)
 assert.equal(p.frame.phase,'play')
 assert(bots().every((b,i)=>b.x!==before[i].x||b.y!==before[i].y))
 run(1178);assert.equal(p.frame.remaining,4)
 for(let i=0;i<3030&&p.frame.phase!=='end';i++)run(1)
 assert.equal(p.frame.podium.length,3);assert.equal(p.frame.leaders.length,0)
 run(320);assert.equal(p.frame.phase,'wait')
 boom(p,{op:'ready'});run(10);assert.equal(bots().length,3)
 p.emit('close');run(10);assert.equal(viewer.frame.remaining,0)
 viewer.emit('close');classic.emit('close')
})

test('shared lobby lets ready players add one trio before play, for one unranked round',t=>{
 const dir=mkdtempSync(join(tmpdir(),'lammah-boom-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const outfile=join(dir,'game.cjs')
 buildSync({entryPoints:['boomServer.ts'],bundle:true,outfile,platform:'node'})
 const {boom,step}=createRequire(import.meta.url)(outfile)
 let now=Date.now()
 t.mock.method(Date,'now',()=>now)
 function run(n){for(let i=0;i<n;i++){now+=25;step(now)}}
 function joinPlayer(name,watch=false){
 const ws=Object.assign(new EventEmitter(),{readyState:1,bufferedAmount:0,send(x){this.frame=JSON.parse(x)}})
 boom(ws,{op:'join',name,watch})
 return ws
 }
 const a=joinPlayer('معجب'),viewer=joinPlayer('مشاهد',true)
 const add=ws=>boom(ws,{op:'addBots'})
 add(viewer);run(12);assert.equal(a.frame.remaining,1)
 add(a);run(12);assert.equal(a.frame.remaining,4)
 const b=joinPlayer('ريان')
 add(b);run(12);assert.equal(b.frame.remaining,5)
 assert.equal(viewer.frame.hasBots,true)
 run(200);assert.equal(b.frame.phase,'play')
 for(let i=0;i<5700&&b.frame.phase!=='end';i++)run(1)
 assert.equal(b.frame.phase,'end');assert.deepEqual(b.frame.leaders,[])
 run(320);assert.equal(a.frame.hasBots,false)
 boom(a,{op:'ready'});boom(b,{op:'ready'})
 const c=joinPlayer('نايف')
 run(120);assert.equal(c.frame.phase,'count')
 add(b);run(120);assert.equal(c.frame.phase,'count');assert.equal(c.frame.remaining,6)
 run(100);assert.equal(a.frame.phase,'play')
 for(const ws of [a,b,c])ws.emit('close')
 run(12);assert.equal(viewer.frame.hasBots,false)
 viewer.emit('close')
})
