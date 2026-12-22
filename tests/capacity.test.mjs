import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('20 human slots plus one dragon, capacity rejection and immediate reuse',t=>{
 const dir=mkdtempSync(join(tmpdir(),'lammah-map-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const outfile=join(dir,'arena.cjs')
 buildSync({entryPoints:['app/api/worms/route.ts'],bundle:true,outfile,platform:'node'})
 const {dispatch}=createRequire(import.meta.url)(outfile)
 const tickets=Array.from({length:21},(_,i)=>({token:crypto.randomUUID(),op:'join',name:'test '+i,pic:2,color:3,map:2,compact:true,blue:true}))
 for(const ticket of tickets.slice(0,20))assert.equal(dispatch(ticket).status,200)
 const state=dispatch({...tickets[0],op:'move'}).data
 assert.equal(state.worms.filter(w=>!w.bot).length,20)
 assert.equal(state.worms.filter(w=>w.bot).length,1)
 const food=state.food.map(v=>[v>>15,(v>>3)&4095])
 assert(food.every(([x,y])=>x>=42&&y>=42&&x<3000&&y<3000))
 assert(food.some(([x,y])=>x>2048&&y>2048))
 assert.equal(dispatch(tickets[20]).status,409)
 assert.equal(dispatch({...tickets[0],op:'leave'}).status,200)
 assert.equal(dispatch(tickets[20]).status,200)
})
