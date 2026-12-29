import test from 'node:test'
import assert from 'node:assert/strict'
import {seed,spawn,stock,collisions,collect,owners,targetLength,radius,lootMs,royalValue,simulate,skinColors,advance} from '../app/worms/engine.ts'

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
 assert.equal(new Set(skinColors).size,12)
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

test('size continues to change above 500 and charge shrinks the actual body',()=>{
 const sizes=[]
 for(const score of [40,100,500,1000,3000]){
 const w=spawn(seed(0),'u','u',0,0)
 gain(w,score)
 for(let i=0;i<550;i++)advance(w,40)
 assert.equal(w.path.length,targetLength(w))
 sizes.push([radius(w),w.path.length])
 const n=w.path.length
 w.boost=true
 for(let i=0;i<125;i++)advance(w,40)
 assert.equal(w.score,score-10)
 assert(w.path.length<n)
 gain(w,10);w.boost=false
 for(let i=0;i<30;i++)advance(w,40)
 assert.equal(w.path.length,n)
 }
 for(let i=1;i<sizes.length;i++)for(let j=0;j<2;j++)assert(sizes[i][j]>sizes[i-1][j])
 assert(sizes[4][0]>sizes[2][0]*1.65)
 assert(sizes[4][1]>sizes[2][1]*2)
})

import {size,capacity,distance,foodCount} from '../app/worms/engine.ts'
test('walls and corners kill even with shield or boost, without a private balance',()=>{
 for(const boost of [true,false])for(const x of [30,1500,size-30])for(const y of [30,1500,size-30]){
  if(x===1500&&y===1500)continue
  const s=seed(0),w=spawn(s,'a','a',0,0)
  s.worms=[w];owners.set(w,'mine')
  w.path=[[x,y]];w.angle=w.aim=Math.atan2(y-size/2,x-size/2);gain(w,1000);w.boost=boost
  tick(s)
  assert.equal(w.dead,'حاجز الساحة')
  assert.equal(w.kills,0)
  tick(s)
  assert(!('trails' in s));assert.equal(s.claims.length,0)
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
 const s=seed(0),a=spawn(s,'a','a',0,0),b=spawn(s,'b','b',1,1),c=spawn(s,'c','c',2,2)
 owners.set(a,'private');owners.set(b,'hunter')
 a.score=score;a.shield=b.shield=c.shield=0
 a.path=Array.from({length:100},(_,i)=>[500+i*8,800])
 b.path=[[500,1200],[500,800]];c.path=[[400,400]]
 s.worms=[a,b,c];s.food=[];s.royal=[2500,2700]
 collisions(s)
 assert(a.dead);assert.equal(b.kills,1);assert.equal(s.food.length,0)
 return {s,a,b,c}
}
for(const score of [1,2,101,500,2000,3000,10001])test('all existing opponents share exactly '+score+' points, replay starts at zero',()=>{
 const {s,a,b,c}=duel(score)
 const gems=prizes(s,b)
 assert.deepEqual(gems,prizes(s,c))
 assert.equal(gems.reduce((sum,g)=>sum+g.value,0),score)
 assert.deepEqual(prizes(s,a),[])
 const replay=spawn(s,'new','renamed',4,10),fresh=spawn(s,'x','a',0,1)
 owners.set(replay,'private');replay.shield=fresh.shield=0
 s.worms.push(replay,fresh)
 for(const [i,g] of gems.entries()){
 replay.path=fresh.path=[g.point];collect(s)
 assert.equal(replay.score+fresh.score,0)
 assert.equal(prizes(s,replay).length+prizes(s,fresh).length,0)
 const w=i%2?b:c,prior=w.score
 w.path=[g.point];collect(s);collect(s)
 assert.equal(w.score,prior+g.value)
 assert.equal(b.score+c.score+prizes(s,b).reduce((t,x)=>t+x.value,0),score)
 }
 assert.equal(b.score+c.score,score)
 assert.deepEqual(prizes(s,c),[])
 assert.equal(targetLength(replay),17)
})
test('owner replay and hunter elimination do not revoke other claims, expiry is final',()=>{
 const {s,b,c}=duel(100)
 const [g1,g2]=prizes(s,c)
 b.dead='out'
 const replay=spawn(s,'new','a',0,0);owners.set(replay,'private')
 replay.path=[g1.point];replay.shield=0;s.worms.push(replay)
 collect(s)
 assert.equal(replay.score,0);assert(prizes(s,c).length)
 s.at=lootMs-1;c.path=[g1.point];collect(s);assert.equal(c.score,g1.value)
 s.at=lootMs;c.path=[g2.point];collect(s);assert.equal(c.score,g1.value)
 assert.deepEqual(prizes(s,c),[])
})
test('same profile in a second tab, bots and shielded spawns cannot harvest a defeat',()=>{
 const s=seed(0),[a,b,c,d]=['a','b','c','d'].map(id=>spawn(s,id,id,0,0))
 s.worms=[a,b,c,d];s.food=[];s.royal=[2700,2700]
 owners.set(a,'shared');owners.set(b,'shared')
 a.path=[[30,300]];a.aim=a.angle=Math.PI;a.score=300
 b.path=[[70,300]];d.path=[[70,300]];c.path=[[70,300]];c.bot=true
 tick(s)
 assert(a.dead);assert.equal(prizes(s,b).length+prizes(s,c).length,0)
 assert.equal(prizes(s,d).length,1)
 b.shield=c.shield=0;collect(s);assert.equal(d.score+b.score+c.score,0)
 d.shield=0;collect(s);assert.equal(d.score,300)
})
test('head-on drops both scores once for the surviving rival',()=>{
 const s=seed(0),[a,b,c]=['a','b','c'].map(id=>spawn(s,id,id,0,0))
 s.worms=[a,b,c];a.path=b.path=[[500,500]];c.path=[[2000,2000]]
 a.score=500;b.score=3000;a.shield=b.shield=c.shield=0
 collisions(s);collisions(s)
 assert(a.dead&&b.dead&&!c.dead)
 assert.equal(prizes(s,c).reduce((t,x)=>t+x.value,0),3500)
})
test('one 100-point crown relocates after each human capture and cannot be double spent',()=>{
 const s=seed(0),[a,b,bot]=['a','b','bot'].map(id=>spawn(s,id,id,0,0))
 s.worms=[a,b,bot];bot.bot=true;bot.shield=0
 for(let i=1;i<=100;i++){
 const old=s.royal
 assert(old.every(v=>v>=140&&v<=size-140))
 a.shield=b.shield=50
 bot.path=b.path=[old];a.path=[[old[0]+40,old[1]]]
 collect(s);assert.deepEqual(s.royal,old)
 a.shield=b.shield=0;collect(s);collect(s)
 assert.equal(a.score+bot.score,0);assert.equal(b.score,i*100);assert.equal(b.crowns,i)
 assert(distance(old,s.royal)>=(size/3)**2)
 assert.equal(s.food.filter(f=>f[2]===7).length,3)
 }
 assert.equal(royalValue,100)
})
test('equidistant heads split no item and never create duplicate points',()=>{
 const s=seed(0),[a,b]=['a','b'].map(id=>spawn(s,id,id,0,0))
 s.worms=[a,b];s.royal=[1500,1500]
 a.shield=b.shield=0;a.angle=a.aim=0;b.angle=b.aim=Math.PI
 a.path=[[1470,1500]];b.path=[[1530,1500]];s.food=[]
 tick(s)
 assert.equal(a.score+b.score,100);assert.equal(a.crowns+b.crowns,1)
 assert(a.score===100||b.score===100)
})

test('server and two different render rates grow by the same amount',()=>{
 const lengths=[40,20,8].map(ms=>{
 const w=spawn(seed(0),'a','a',1,2);gain(w,100)
 for(let k=0;k<1000;k+=ms)advance(w,ms)
 return w.path.length
 })
 assert.deepEqual(lengths,[42,42,42])
})
test('boost still spends length at the physics cap',()=>{
 const w=spawn(seed(0),'a','a',1,2)
 gain(w,10000)
 for(let i=0;i<550;i++)advance(w,40)
 const n=w.path.length
 w.boost=true
 for(let i=0;i<25;i++)advance(w,40)
 assert.equal(w.score,9998);assert.equal(w.path.length,n-4)
 gain(w,2);w.boost=false
 for(let i=0;i<5;i++)advance(w,40)
 assert.equal(w.path.length,n)
})
