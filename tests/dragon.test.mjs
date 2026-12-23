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
for(const score of [1,15,121,500,1000,10001])test('outsider cannot collect, exact owner claim at '+score,()=>{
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
 const outsider=spawn(s,'c','b',1,1);owners.set(outsider,'stranger');outsider.path=[[0,100]];recover(s,outsider);assert.equal(outsider.score,0)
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

import {gain,tick} from '../app/worms/engine.ts'

test('empty tank stays empty, actual food unlocks boost, final point stops it',()=>{
 const s=seed(0),w=spawn(s,'u','u',0,0)
 s.worms=[w];w.angle=w.aim=0;w.path[0]=[200,200]
 w.boost=true;advance(w,100)
 assert.equal(w.path[0][0],215.8)
 assert.equal(w.boost,false)
 s.food=[[222,200,2]]
 tick(s)
 assert.equal(w.score,1)
 w.boost=true
 for(let i=0;i<12;i++)advance(w,40)
 assert.equal(w.score,1)
 assert.equal(w.path.length,19)
 advance(w,40)
 assert.equal(w.score,0)
 assert.equal(w.path.length,17)
 assert.equal(w.boost,false)
 for(let i=0;i<500;i++)advance(w,40)
 assert.equal(w.score,0)
 gain(w,5);w.boost=true;advance(w,100)
 assert.equal(w.boost,true)
 assert.equal(w.energy,80)
})

test('repeated short presses cost the same, no refill when idle',()=>{
 const w=spawn(seed(0),'u','u',0,0)
 gain(w,15)
 for(let j=0;j<40;j++)advance(w,40)
 for(let j=0;j<10;j++){
  w.boost=true;advance(w,100)
  w.boost=false;advance(w,200)
 }
 assert.equal(w.score,13);assert.equal(w.path.length,43)
})

test('even a capped dragon shrinks, regrows by eating and cannot go negative',()=>{
 const w=spawn(seed(0),'u','u',0,0)
 gain(w,1000)
 for(let i=0;i<260;i++)advance(w,40)
 assert.equal(w.path.length,260)
 w.boost=true
 for(let i=0;i<25;i++)advance(w,40)
 assert.equal(w.path.length,256)
 assert.equal(w.score,998)
 w.boost=false
 for(let i=0;i<50;i++)advance(w,40)
 assert.equal(w.path.length,256)
 gain(w,1);advance(w,40);advance(w,40)
 assert.equal(w.path.length,258)
})

import {size,capacity,distance,foodCount} from '../app/worms/engine.ts'
test('walls and corners kill even with shield or boost, preserving one trail',()=>{
 for(const boost of [true,false])for(const x of [30,1500,size-30])for(const y of [30,1500,size-30]){
  if(x===1500&&y===1500)continue
  const s=seed(0),w=spawn(s,'a','a',0,0)
  s.worms=[w];owners.set(w,'mine')
  w.path=[[x,y]];w.angle=w.aim=Math.atan2(y-size/2,x-size/2);gain(w,1000);w.boost=boost
  tick(s)
  assert.equal(w.dead,'حاجز الساحة')
  assert.equal(w.kills,0)
  tick(s)
  assert.equal(s.trails.get('mine').score,1000)
 }
})
test('parallel movement inside the boundary survives',()=>{
 const s=seed(0),w=spawn(s,'a','a',0,0)
 s.worms=[w];w.path=[[27,800]];w.angle=w.aim=Math.PI/2
 tick(s);assert.equal(w.dead,'')
})
test('bounded food and spawn paths for a full arena',()=>{
 const s=seed(0)
 assert.equal(s.food.length,foodCount)
 assert.equal(s.food.filter(f=>f[2]===7).length,3)
 assert(s.food.every(([x,y])=>x>=40&&x<=size-40&&y>=40&&y<=size-40))
 for(let i=0;i<capacity;i++)s.worms.push(spawn(s,''+i,'test',0,0))
 stock(s)
 assert.equal(s.worms.length,21)
 assert(s.worms.every(w=>w.path.every(p=>p.every(v=>v>=26&&v<=size-26))))
})

import {prizes} from '../app/worms/engine.ts'
function duel(score){
 const s=seed(0),a=spawn(s,'a','a',0,0),b=spawn(s,'b','b',1,1)
 owners.set(a,'private');owners.set(b,'hunter')
 a.score=score;a.shield=b.shield=0
 a.path=Array.from({length:100},(_,i)=>[500+i*8,800])
 b.path=[[500,1200],[500,800]]
 s.worms=[a,b];s.food=[]
 collisions(s)
 assert(a.dead);assert.equal(b.kills,1);assert.equal(s.food.length,0)
 return {s,a,b}
}
for(const score of [1,2,101,500,2000])test('hunter collects only touched gems once, conserved total '+score,()=>{
 const {s,b}=duel(score)
 const gems=prizes(s,b)
 assert.equal(gems.reduce((sum,g)=>sum+g.value,0),Math.min(250,Math.floor(score/2)))
 const respawn=spawn(s,'new','a',0,0);owners.set(respawn,'private')
 assert.deepEqual(prizes(s,respawn),[])
 for(const g of gems){
 b.path=[g.point];const before=b.score
 recover(s,b);recover(s,b)
 assert.equal(b.score,before+g.value)
 assert.equal(s.trails.get('private').score+b.score,score)
 }
 respawn.path=[[500,800]];recover(s,respawn)
 assert.equal(respawn.score+b.score,score)
})
test('partial pickup ends on owner return or expiry',()=>{
 for(const expired of [true,false]){
 const {s,b}=duel(100)
 const gems=prizes(s,b)
 b.path=[gems[0].point];recover(s,b)
 assert.equal(b.score,10)
 const r=spawn(s,'new','a',0,0);owners.set(r,'private');r.path=[[500,800]]
 if(expired)s.at=20000
 else recover(s,r)
 b.path=[gems[1].point];recover(s,b)
 assert.equal(b.score,10);assert.deepEqual(prizes(s,b),[])
 recover(s,r);assert.equal(r.score,90)
 }
})
