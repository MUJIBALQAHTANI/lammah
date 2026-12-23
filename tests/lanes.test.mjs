import test from 'node:test'
import assert from 'node:assert/strict'
import {extension,axis,houses,hedges,advance,height,outer,inner,clear,detour} from '../app/lanes.ts'

test('all houses block runners, jumps, boosted steps and line of sight',()=>{
 for(const h of houses){
 const p={x:h.x,y:h.y-110},end={x:h.x,y:h.y+110}
 assert.equal(clear(p,end),false)
 assert.notEqual(detour(p,0,205).x,0)
 advance(p,0,215,inner,36)
 assert.equal(p.y,h.y-h.d-12)
 }
})
test('jump arc clears a low planter and lands',()=>{
 assert.equal(height(1000,1000),0)
 assert.equal(height(1000,1380),36)
 assert.equal(height(1000,1760),0)
 for(const h of hedges){
 const side=Math.sign(h.x)
 const p={x:h.x+side*60,y:h.y}
 advance(p,-side*65,0,outer,0)
 assert.equal(p.x,h.x+side*17)
 advance(p,-side*35,0,outer,36)
 assert.equal(p.x,h.x-side*18)
 }
})
test('all main roads reach the expanded perimeter',()=>{
 for(const [x,y] of [[1,0],[0,-1],[-1,0],[0,1]]){
 const p={x:0,y:0}
 advance(p,x*3400,y*3400,outer,0)
 assert.equal(Math.hypot(p.x,p.y-axis(p.y)),outer)
 }
})

test('Jaw connects to the town and the whole road stays playable after shrinking',()=>{
 const p={x:0,y:0}
 advance(p,0,-3500,inner,0)
 assert.equal(p.y,-extension-inner)
 advance(p,0,3500,inner,0)
 assert.ok(Math.abs(p.y-500)<1e-8)
 assert.equal(houses.filter(b=>b.rest).length,8)
})
