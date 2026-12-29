export const size=3000, step=40,capacity=20,foodCount=468
export const colors=['#32f7da','#ff568d','#ffbd30','#9580ff','#44bfff','#adfb42','#ff7145','#e977fe','#f5faff','#24e87a','#5ea6ff','#ff5139','#40ffd2','#ffdb54','#ff79ef','#c18dff']
export type Point=[number,number]
export type Food=[number,number,number]
export type Worm={id:string,name:string,pic:number,color:number,path:Point[],angle:number,aim:number,score:number,shield:number,dead:string,bot:boolean,boost:boolean,energy:number,crowns:number,bodyLimit?:number,growthMs?:number,kills:number,seen:number}
export const skinColors=[6,4,3,0,1,2,10,11,12,13,14,15]
export const royalValue=100, lootMs=20000
export const owners=new WeakMap<Worm,string>()
type Prize={point:Point,value:number}
type Claim={rivals:WeakSet<Worm>,expires:number,gems:Prize[]}
export type World={claims:Claim[],royal:Point,at:number,worms:Worm[],food:Food[]}
export const bound=(x:number,margin=0)=>Math.min(size-margin,Math.max(margin,x))
export const distance=(a:Point,b:Point)=>(a[0]-b[0])**2+(a[1]-b[1])**2
export const radius=(w:Worm)=>14+Math.min(40,Math.sqrt(w.score)*.60)
const wall=(w:Worm)=>Math.max(26,radius(w)+5)
const rnd=()=>42+Math.floor(Math.random()*(size-84))
const point=():Point=>[rnd(),rnd()]
const place=(a:number)=>Math.round(bound(a,26)*10)/10
export function spawn(s:World,id:string,name:string,pic:number,color:number):Worm{
 // Prefer clear lanes with enough space for the entire starting tail.
 let p:Point=[size/2,size/2],best=-1
 for(let n=0;n<60;n++){
 const q:Point=[180+Math.random()*(size-360),180+Math.random()*(size-360)]
 let nearest=distance(q,s.royal)
 for(const other of s.worms)if(!other.dead){
 for(const v of other.path)nearest=Math.min(nearest,distance(q,v))
 }
 if(nearest>best){best=nearest;p=q}
 if(best>=325**2)break
 }
 const a=Math.random()*Math.PI*2
 return {id,name,pic,color,angle:a,aim:a,bot:false,dead:'',score:0,kills:0,crowns:0,shield:2500,boost:false,energy:100,seen:s.at,
 path:Array.from({length:17},(_,i)=>[place(p[0]-i*8*Math.cos(a)),place(p[1]-i*8*Math.sin(a))])}
}
export function seed(now:number):World{
 const s:World={claims:[],royal:[0,0],at:now,worms:[],food:[]}
 fill(s);moveRoyal(s);return s
}
// One arena-wide crown, independent of the 3-bit food stream. Ensure it
// moves at least a third of the map and never lands on a second claimant.
function moveRoyal(s:World){
 const blue=s.food.filter(f=>f[2]===7)
 const fallback:Point=[s.royal[0]<size/2?size-140:140,s.royal[1]<size/2?size-140:140]
 let best=fallback,margin=-1
 for(let j=0;j<64;j++){
 const q:Point=j===63?fallback:[140+Math.floor(Math.random()*(size-280)),140+Math.floor(Math.random()*(size-280))]
 if(distance(q,s.royal)<(size/3)**2)continue
 let gap=Infinity
 for(const [x,y] of blue)gap=Math.min(gap,distance(q,[x,y]))
 for(const w of s.worms)if(!w.dead){
 gap=Math.min(gap,distance(q,w.path[0]))
 for(let i=1;i<w.path.length;i+=6)gap=Math.min(gap,distance(q,w.path[i])*4)
 }
 if(gap>margin){margin=gap;best=q}
 if(gap>360**2)break
 }
 s.royal=best
}
function fill(s:World){
 const blue:Point[]=[]
 for(const [x,y,n] of s.food)if(n===7)blue.push([x,y])
 while(blue.length<3){
 let best=point(),margin=-1
 for(let j=0;j<64;j++){
 const p=point()
 let gap=s.royal[0]?Math.min(size,Math.sqrt(distance(p,s.royal))*3):size
 for(const q of blue)gap=Math.min(gap,Math.sqrt(distance(p,q)))
 for(const w of s.worms)if(!w.dead)gap=Math.min(gap,Math.sqrt(distance(p,w.path[0]))*2.5)
 if(gap>margin){margin=gap;best=p}
 if(gap>=size/3)break
 }
 blue.push(best);s.food.push([...best,7])
 }
 while(s.food.length<foodCount)s.food.push([rnd(),rnd(),Math.random()<.055?6:Math.floor(Math.random()*6)])}
// energy is the remaining percentage of the current point, not a regenerating tank.
export const boostPointMs=500
// Keep the early growth spurt, then taper smoothly so late-game
// silhouettes remain distinct without unbounded physics or packets.
function naturalLength(w:Worm){
 return w.score<=40?17+2*w.score:Math.min(545,97+Math.floor(8*(Math.sqrt(w.score+24)-8)))
}
export const targetLength=(w:Worm)=>w.bodyLimit??naturalLength(w)
export function gain(w:Worm,points:number){
 w.score+=points
 if(w.bodyLimit!==undefined)w.bodyLimit=Math.min(naturalLength(w),w.bodyLimit+2*points)
}
export function advance(w:Worm,ms:number){
 const d=w.aim-w.angle,turn=Math.atan2(Math.sin(d),Math.cos(d))
 w.angle+=Math.max(-.006*ms,Math.min(.006*ms,turn))
 let fastMs=0
 if(w.boost&&w.score>0){
  const remaining=(w.score-1)*boostPointMs+w.energy*boostPointMs/100
  fastMs=Math.min(ms,remaining)
  const left=Math.max(0,Math.round((remaining-fastMs)*1000)/1000)
  const next=Math.ceil(left/boostPointMs)
  const spent=w.score-next
  if(spent>0){
   const shorter=targetLength(w)-2*spent
   w.score=next
   // Keep the boost cost visible even between growth thresholds, but
   // never let sustained boosting erase a large dragon's whole tail.
   const limit=naturalLength(w)
   w.bodyLimit=Math.min(limit,Math.max(Math.ceil(limit*.91),shorter))
  }
  w.energy=next?(left-(next-1)*boostPointMs)*100/boostPointMs:100
 }
 if(!w.score)w.boost=false
 const length=fastMs*.265+(ms-fastMs)*.158,h=w.path[0]
 const vx=Math.cos(w.angle),vy=Math.sin(w.angle)
 const head:Point=[place(h[0]+vx*length),place(h[1]+vy*length)]
 const limit=targetLength(w)
 if(w.path.length>limit)w.path.length=limit
 // A 120 Hz display must not grow a longer body than a 25 Hz server.
 if(w.path.length<limit){
 let elapsed=(w.growthMs??0)+ms
 while(elapsed>=step&&w.path.length<limit){
 w.path.push([...w.path[w.path.length-1]])
 elapsed-=step
 }
 w.growthMs=w.path.length<limit?elapsed:0
 }else w.growthMs=0
 w.path[0]=head
 let prev=head
 for(let j=1;j<w.path.length;j++){
 const p=w.path[j],x=p[0]-prev[0],y=p[1]-prev[1],l=Math.hypot(x,y)
 if(l<.001)break
 const q:Point=[place(prev[0]+x*8/l),place(prev[1]+y*8/l)]
 w.path[j]=q;prev=q
 }

}
// Eligibility belongs to a live object in this round. No name, token or
// client-supplied identifier can carry a claim over to a new life.
function drop(s:World,victim:Worm){
 if(!victim.score)return
 const owner=owners.get(victim)
 const rivals=s.worms.filter(w=>!w.dead&&!w.bot&&w.id!==victim.id&&(!owner||owners.get(w)!==owner))
 if(!rivals.length)return
 const count=Math.min(14,victim.score,Math.max(1,Math.floor(victim.path.length/10)))
 const gems:Prize[]=[]
 for(let i=0;i<count;i++){
 const [x,y]=victim.path[Math.floor((i+.5)*victim.path.length/count)]
 const value=Math.floor(victim.score/count)+(i<victim.score%count?1:0)
 gems.push({point:[Math.round(bound(x,68)),Math.round(bound(y,68))],value})
 }
 s.claims.push({rivals:new WeakSet(rivals),expires:s.at+lootMs,gems})
}
export function prizes(s:World,w:Worm){
 if(w.dead||w.bot)return []
 return s.claims.filter(c=>c.expires>s.at&&c.rivals.has(w)).flatMap(c=>c.gems)
}
// Resolve every item once per server step, nearest head first. Break exact
// ties randomly instead of permanently favoring whoever joined first.
export function collect(s:World){
 const players=s.worms.filter(w=>!w.dead&&!w.bot&&!w.shield)
 function closest(point:Point,pad:number,rivals?:WeakSet<Worm>){
 let winner:Worm|undefined,best=Infinity,ties=0
 for(const w of players){
 if(rivals&&!rivals.has(w))continue
 const d=distance(w.path[0],point)
 if(d>(radius(w)+pad)**2||d>best)continue
 if(d<best){ties=1;best=d;winner=w}
 else if(Math.random()<1/++ties)winner=w
 }
 return winner
 }
 const king=closest(s.royal,30)
 if(king){gain(king,royalValue);king.crowns++;moveRoyal(s)}
 for(const c of s.claims){
 if(c.expires<=s.at)continue
 c.gems=c.gems.filter(g=>{
 const w=closest(g.point,22,c.rivals)
 if(!w)return true
 gain(w,g.value)
 return false
 })
 }
}
export function collisions(s:World){
 const alive=s.worms.filter(w=>!w.dead&&w.shield<=0)
 const lost=new Map<Worm,Worm>()
 for(const w of alive)for(const other of alive){
 if(w===other)continue
 const r=(radius(w)+radius(other))*.91
 if(other.path.some(p=>distance(p,w.path[0])<r*r)){lost.set(w,other);break}
 }
 for(const [w,killer] of lost){
 killer.kills++
 eliminate(s,w,killer.name)
 }
}
function eliminate(s:World,w:Worm,cause:string){
 w.dead=cause;w.seen=s.at;w.boost=false
 drop(s,w)
}
export function tick(s:World){
 s.at+=step
 if(s.claims.length)s.claims=s.claims.filter(c=>c.expires>s.at&&c.gems.length&&s.worms.some(w=>!w.dead&&c.rivals.has(w)))
 if(Math.floor(s.at/step)%3===0)think(s)
 for(const w of s.worms){
 if(w.dead)continue
 if(!w.bot&&s.at-w.seen>600)w.boost=false
 w.shield=Math.max(0,w.shield-step)
 advance(w,step)
 const edge=wall(w)
 if(w.path[0].some(v=>v<=edge||v>=size-edge))eliminate(s,w,"حاجز الساحة")
 }
 collisions(s)
 collect(s)
 for(const w of s.worms)if(!w.dead){
 for(let i=s.food.length-1;i>=0;i--){
 const f=s.food[i]
 if((w.path[0][0]-f[0])**2+(w.path[0][1]-f[1])**2<(radius(w)+(f[2]===7?28:10))**2){gain(w,f[2]===7?15:f[2]===6?5:1);s.food.splice(i,1)}
 }}
 fill(s)
}
export function simulate(s:World,now:number){
 s.worms=s.worms.filter(w=>w.bot?(!w.dead||now-w.seen<2500):now-w.seen<(w.dead?60000:9000))
 stock(s)
 if(now-s.at>600)s.at=now-600
 while(s.at+step<=now)tick(s)
}

export const dragons=['لهيب']
export const tier=(score:number)=>score>=1000?2:score>=500?1:0
export function stock(s:World){
 if(!s.worms.some(w=>!w.bot&&!w.dead)){
 s.worms=s.worms.filter(w=>!w.bot)
 return
 }
 for(let i=0;i<dragons.length;i++){
 const id='dragon'+i
 if(s.worms.some(w=>w.id===id))continue
 const bot=spawn(s,id,dragons[i],i,6)
 bot.bot=true
 s.worms.push(bot)
 }
}
export function think(s:World){
 const humans=s.worms.filter(w=>!w.bot&&!w.dead&&!w.shield).sort((a,b)=>b.score-a.score)
 const target=humans[0],level=tier(target?.score||0)
 for(const bot of s.worms){
 if(!bot.bot||bot.dead)continue
 const head=bot.path[0]
 const near=target?Math.sqrt(distance(head,target.path[0])):Infinity
 const hunt=!!target&&!bot.shield&&(level>=1||near<285)
 let goal:Point=head
 if(hunt){
 // Alternate interception angles as the leader levels up.
 const a=target.angle,lead=96+level*20
 const side=level*24*Math.sin(s.at*.0018)
 goal=[target.path[0][0]+Math.cos(a)*lead-Math.sin(a)*side,target.path[0][1]+Math.sin(a)*lead+Math.cos(a)*side]
 }else{
 let best=Infinity
 for(const [x,y,n] of s.food){
 const value=n===7?4:n===6?4:1
 const cost=distance(head,[x,y])/value
 if(cost<best){best=cost;goal=[x,y]}
 }
 }
 const desired=Math.atan2(goal[1]-head[1],goal[0]-head[0])
 const obstacles:{point:Point,range:number}[]=[],edge=wall(bot)
 for(const w of s.worms)if(w!==bot&&!w.dead&&!w.shield){
 for(let j=0;j<w.path.length;j+=2)if(distance(head,w.path[j])<155**2)obstacles.push({point:w.path[j],range:(radius(bot)+radius(w)+4)**2})
 }
 let best=Infinity
 for(const a of [desired,bot.angle,bot.angle+.65,bot.angle-.65,bot.angle+1.4,bot.angle-1.4]){
 let cost=1-Math.cos(a-desired)+.1*(1-Math.cos(a-bot.angle))
 for(const d of [28,58,95]){
 const p:Point=[head[0]+Math.cos(a)*d,head[1]+Math.sin(a)*d]
 if(p.some(v=>v<=edge||v>=size-edge))cost+=500/d
 for(const q of obstacles)if(distance(p,q.point)<q.range)cost+=100/d
 }
 if(cost<best){best=cost;bot.aim=a}
 }
 bot.boost=hunt&&near>110&&near<340+level*240&&bot.score>2-level&&best<.5&&Math.cos(bot.angle-bot.aim)>.82
 }
}
