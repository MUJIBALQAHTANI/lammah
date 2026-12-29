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

test('new skins and crown work with older compact clients, no private state is sent',t=>{
 const dir=mkdtempSync(join(tmpdir(),'lammah-crown-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const outfile=join(dir,'arena.cjs')
 buildSync({entryPoints:['app/api/worms/route.ts'],bundle:true,outfile,platform:'node'})
 const {dispatch}=createRequire(import.meta.url)(outfile)
 const a={op:'join',token:crypto.randomUUID(),recovery:crypto.randomUUID(),name:'A',pic:0,color:15,dawn:true,map:2,compact:true}
 const b={...a,name:'B',token:crypto.randomUUID(),recovery:crypto.randomUUID(),dawn:false,color:4}
 const fresh=dispatch({...a,score:3000,crowns:4}).data
 const old=dispatch(b).data
 assert.deepEqual(fresh.royal,old.royal)
 assert.equal(fresh.crowns,0)
 assert.equal(fresh.worms.find(w=>w.id===fresh.id).color,15)
 assert.equal(fresh.worms.find(w=>w.id===fresh.id).score,0)
 assert(old.worms.every(w=>w.color<10))
 for(const frame of [fresh,old]){
 assert(!('trail' in frame||'claims' in frame))
 assert(!JSON.stringify(frame).includes(a.recovery))
 }
 assert.equal(dispatch({...a,token:crypto.randomUUID(),name:'C',color:16}).status,400)
})
