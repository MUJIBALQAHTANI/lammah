import test from 'node:test'
import assert from 'node:assert/strict'
import {seed,spawn,stock,collisions,recover,owners,simulate,skinColors,advance} from '../app/worms/engine.ts'

test('one rival only, including after respawn',()=>{
 const s=seed(0),w=spawn(s,'h','a',0,0)
 s.worms.push(w)
 for(let i=0;i<10;i++)stock(s)
 assert.equal(s.worms.length,2)
 const bot=s.worms[1]
 bot.dead='a';bot.seen=0
 simulate(s,2600)
 assert.equal(s.worms.filter(x=>x.bot).length,1)
 assert.notEqual(s.worms[1],bot)
 assert.equal(new Set(skinColors).size,6)
})
for(const score of [1,15,121,500,1000,10001])test('private, exact, single claim at '+score,()=>{
 const s=seed(0)
 const a=spawn(s,'a','a',0,0),b=spawn(s,'b','b',1,1)
 owners.set(a,'private');owners.set(b,'other')
 a.score=score
 a.path=Array.from({length:Math.min(260,17+score*2)},(_,i)=>[8*i%1800,100])
 b.path=[[500,400],[0,100]]
 a.shield=b.shield=0
 s.worms=[a,b];s.food=Array(260).fill([900,800,2])
 collisions(s)
 assert(a.dead)
 assert.equal(s.trails.get('private').score,score)
 b.path=[[0,100]];recover(s,b)
 assert.equal(b.score,0)
 const r=spawn(s,'new','changed',2,3)
 owners.set(r,'private')
 r.score=8;r.path=[a.path.at(-1)]
 recover(s,r);recover(s,r)
 assert.equal(r.score,score+8)
 assert.equal(s.trails.size,0)
 for(let i=0;i<260;i++)advance(r,40)
 assert.equal(r.path.length,Math.min(260,17+(score+8)*2))
})
test('a second defeat carries unclaimed points to the newest trail',()=>{
 const s=seed(0),b=spawn(s,'b','b',1,2)
 b.shield=0
 for(const score of [1000,15]){
  const a=spawn(s,'a','a',2,4)
  owners.set(a,'p');a.path=[[score,300]];a.shield=0;a.score=score
  b.path=[[100,700],a.path[0]]
  s.worms=[a,b]
  collisions(s)
 }
 const c=spawn(s,'c','c',4,1)
 owners.set(c,'p')
 c.path=[[1000,300]];recover(s,c);assert.equal(c.score,0)
 c.path=[[15,300]];recover(s,c);assert.equal(c.score,1015)
})
