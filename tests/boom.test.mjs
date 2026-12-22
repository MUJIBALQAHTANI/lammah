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
 run(180);assert.equal(state().remaining,19)
 for(let i=2;i<19;i++)players[i].emit('close')
 run(300)
 assert.equal(state().phase,'end')
 assert.equal(state().podium.length,3)
 assert.equal(state().leaders[0].points,1)
 players.forEach(p=>p.emit('close'))
})
