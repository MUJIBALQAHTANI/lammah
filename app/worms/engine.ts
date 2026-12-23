export const size=3000, step=40,capacity=20,foodCount=468
export const colors=['#32f7da','#ff568d','#ffbd30','#9580ff','#44bfff','#adfb42','#ff7145','#e977fe','#f5faff','#24e87a']
export type Point=[number,number]
export type Food=[number,number,number]
export type Worm={id:string,name:string,pic:number,color:number,path:Point[],angle:number,aim:number,score:number,shield:number,dead:string,bot:boolean,boost:boolean,energy:number,bodyLimit?:number,kills:number,seen:number}
export const skinColors=[6,4,3,0,1,2]
export type Trail={score:number,points:Point[],at:number}
export const owners=new WeakMap<Worm,string>()
type Prize={point:Point,value:number}
type Claim={hunter:Worm,owner?:string,expires:number,gems:Prize[]}
export type World={claims:Claim[],trails:Map<string,Trail>,at:number,worms:Worm[],food:Food[]}
export const bound=(x:number,margin=0)=>Math.min(size-margin,Math.max(margin,x))
export const distance=(a:Point,b:Point)=>(a[0]-b[0])**2+(a[1]-b[1])**2
export const radius=(w:Worm)=>14+Math.min(10,Math.sqrt(w.score)*.72)
const rnd=()=>42+Math.floor(Math.random()*(size-84))
const point=():Point=>[rnd(),rnd()]
const place=(a:number)=>Math.round(bound(a,26)*10)/10
export function spawn(s:World,id:string,name:string,pic:number,color:number):Worm{
 // Prefer clear lanes with enough space for the entire starting tail.
 let p:Point=[size/2,size/2],best=-1
 for(let n=0;n<60;n++){
 const q:Point=[180+Math.random()*(size-360),180+Math.random()*(size-360)]
 let nearest=Infinity
 for(const other of s.worms)if(!other.dead){
 for(const v of other.path)nearest=Math.min(nearest,distance(q,v))
 }
 if(nearest>best){best=nearest;p=q}
 if(best>=325**2)break
 }
 const a=Math.random()*Math.PI*2
 return {id,name,pic,color,angle:a,aim:a,bot:false,dead:'',score:0,kills:0,shield:2500,boost:false,energy:100,seen:s.at,
 path:Array.from({length:17},(_,i)=>[place(p[0]-i*8*Math.cos(a)),place(p[1]-i*8*Math.sin(a))])}
}
export function seed(now:number):World{
 const s:World={claims:[],trails:new Map(),at:now,worms:[],food:[]}
 fill(s);return s
}
function fill(s:World){
 const blue:Point[]=[]
 for(const [x,y,n] of s.food)if(n===7)blue.push([x,y])
 while(blue.length<3){
 let best=point(),margin=-1
 for(let j=0;j<64;j++){
 const p=point()
 let gap=size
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
const targetLength=(w:Worm)=>w.bodyLimit??Math.min(260,17+w.score*2)
export function gain(w:Worm,points:number){
 if(w.bodyLimit!==undefined)w.bodyLimit=Math.min(260,w.bodyLimit+2*points)
 w.score+=points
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
   w.bodyLimit=next?Math.max(17,targetLength(w)-spent*2):17
   w.score=next
  }
  w.energy=next?(left-(next-1)*boostPointMs)*100/boostPointMs:100
 }
 if(!w.score)w.boost=false
 const length=fastMs*.265+(ms-fastMs)*.158,h=w.path[0]
 const vx=Math.cos(w.angle),vy=Math.sin(w.angle)
 const head:Point=[place(h[0]+vx*length),place(h[1]+vy*length)]
 const limit=targetLength(w)
 if(w.path.length>limit)w.path.length=limit
 if(w.path.length<limit)w.path.push([...w.path[w.path.length-1]])
 w.path[0]=head
 let prev=head
 for(let j=1;j<w.path.length;j++){
 const p=w.path[j],x=p[0]-prev[0],y=p[1]-prev[1],l=Math.hypot(x,y)
 if(l<.001)break
 const q:Point=[place(prev[0]+x*8/l),place(prev[1]+y*8/l)]
 w.path[j]=q;prev=q
 }

}
// Only the surviving human hunter sees this offer. The owner's balance
// remains intact until pickup. Never expose the private owner key.
function offer(s:World,victim:Worm,hunter:Worm,owner?:string){
 const amount=Math.min(250,Math.floor(victim.score/2))
 if(!amount)return
 const count=Math.min(5,amount,Math.ceil(victim.path.length/8))
 const gems:Prize[]=[]
 for(let i=0;i<count;i++){
 const point=victim.path[Math.floor((i+.5)*victim.path.length/count)]
 gems.push({point,value:Math.floor(amount/count)+(i<amount%count?1:0)})
 }
 s.claims.push({hunter,owner,expires:s.at+20000,gems})
}
export function prizes(s:World,w:Worm){
 return s.claims.filter(c=>c.hunter===w&&!w.dead&&c.expires>s.at).flatMap(c=>c.gems)
}
export function recover(s:World,w:Worm){
 if(w.dead||w.bot)return
 const owner=owners.get(w)
 const near=(p:Point)=>distance(w.path[0],p)<(radius(w)+24)**2
 const trail=owner&&s.trails.get(owner)
 if(owner&&trail&&trail.points.some(near)){
 s.trails.delete(owner)
 s.claims=s.claims.filter(c=>c.owner!==owner)
 gain(w,trail.score)
 }
 for(const c of s.claims){
 if(c.hunter!==w||c.expires<=s.at)continue
 const balance=c.owner?s.trails.get(c.owner):undefined
 if(c.owner&&!balance)continue
 c.gems=c.gems.filter(g=>{
 if(!near(g.point))return true
 if(balance)balance.score-=g.value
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
 eliminate(s,w,killer.name,lost.has(killer)||killer.bot?undefined:killer)
 }
}
function eliminate(s:World,w:Worm,cause:string,hunter?:Worm){
 w.dead=cause;w.seen=s.at;w.boost=false
 const owner=owners.get(w)
 s.claims=s.claims.filter(c=>c.hunter!==w&&(!owner||c.owner!==owner))
 if(owner){
 const score=w.score+(s.trails.get(owner)?.score||0)
 if(score>0)s.trails.set(owner,{score,at:s.at,points:w.path.filter((_,i)=>i%4===0||i===w.path.length-1)})
 }
 if(hunter&&w.score>0){
 offer(s,w,hunter,owner)
 return
 }
 for(let i=0;i<w.path.length&&s.food.length<foodCount+92;i+=3){
 const [x,y]=w.path[i]
 s.food.push([Math.round(bound(x+Math.random()*20-10,32)),Math.round(bound(y+Math.random()*20-10,32)),i%12===0?6:i%6])
 }
}
export function tick(s:World){
 s.at+=step
 if(s.claims.length)s.claims=s.claims.filter(c=>c.expires>s.at&&c.gems.length&&!c.hunter.dead&&s.worms.includes(c.hunter))
 if(Math.floor(s.at/step)%3===0)think(s)
 for(const w of s.worms){
 if(w.dead)continue
 if(!w.bot&&s.at-w.seen>600)w.boost=false
 w.shield=Math.max(0,w.shield-step)
 advance(w,step)
 if(w.path[0].some(v=>v<=26||v>=size-26))eliminate(s,w,"حاجز الساحة")
 }
 collisions(s)
 for(const w of s.worms)if(!w.dead){
 recover(s,w)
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
 const obstacles:Point[]=[]
 for(const w of s.worms)if(w!==bot&&!w.dead&&!w.shield){
 for(let j=0;j<w.path.length;j+=2)if(distance(head,w.path[j])<155**2)obstacles.push(w.path[j])
 }
 let best=Infinity
 for(const a of [desired,bot.angle,bot.angle+.65,bot.angle-.65,bot.angle+1.4,bot.angle-1.4]){
 let cost=1-Math.cos(a-desired)+.1*(1-Math.cos(a-bot.angle))
 for(const d of [28,58,95]){
 const p:Point=[head[0]+Math.cos(a)*d,head[1]+Math.sin(a)*d]
 if(p.some(v=>v<=26||v>=size-26))cost+=500/d
 for(const q of obstacles)if(distance(p,q)<(radius(bot)+26)**2)cost+=100/d
 }
 if(cost<best){best=cost;bot.aim=a}
 }
 bot.boost=hunt&&near>110&&near<340+level*240&&bot.score>2-level&&best<.5&&Math.cos(bot.angle-bot.aim)>.82
 }
}
