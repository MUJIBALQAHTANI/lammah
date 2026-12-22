import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('auto-start, private picks, timeout, concurrent replay, release and expiry',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'lammah-duel-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const outfile=join(dir,'route.cjs')
 buildSync({entryPoints:['app/api/game/route.ts'],bundle:true,outfile,platform:'node'})
 const {POST}=createRequire(import.meta.url)(outfile)
 let now=Date.now()
 t.mock.method(Date,'now',()=>now)
 const client=()=>{
  const token=crypto.randomUUID()
  return async(op='sync',round=0,value)=> (await POST(new Request('http://localhost/api/game',{
   method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op,round,value,token})
  }))).json()
 }
 const a=client(),b=client(),viewer=client()
 assert.equal((await a('join',0,'نايف')).end,0)
 const first=await b('join',0,'ريان')
 assert.equal(first.round,1)
 assert.equal(first.end-now,13000)
 assert((await a('play',1,0)).error)
 now+=3000
 assert((await viewer('play',1,2)).error)
 assert.equal((await a('play',1,0)).error,'')
 assert.equal((await b()).seats[0].pick,null)
 assert.equal((await viewer()).seats[0].pick,null)
 now+=10000
 assert.equal((await viewer()).result,0)
 assert((await viewer('again',1)).error)
 await Promise.all([a('again',1),b('again',1)])
 assert.equal((await a()).round,2)
 assert.equal((await a()).seats[0].points,1)
 now+=13000
 assert.equal((await a()).result,3)
 assert.equal((await b('stand',2)).me,-1)
 assert.equal((await viewer('join',2,'معجب')).round,3)
 now+=20000
 await viewer()
 now+=11000
 const state=await viewer()
 assert.equal(state.seats[0],null)
 assert.equal(state.me,1)
 assert.equal(state.end,0)
})
