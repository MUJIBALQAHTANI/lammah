export const size=1800, step=40
export const colors=['#32f7da','#ff568d','#ffbd30','#9580ff','#44bfff','#adfb42','#ff7145','#e977fe','#f5faff','#24e87a']
export type Point=[number,number]
export type Food=[number,number,number]
export type Worm={id:string,name:string,pic:number,color:number,path:Point[],angle:number,aim:number,score:number,shield:number,dead:string,bot:boolean,boost:boolean,energy:number,kills:number,seen:number}
export type World={at:number,worms:Worm[],food:Food[]}
export const wrap=(x:number)=>(x%size+size)%size
export const delta=(x:number)=>wrap(x+size/2)-size/2
export const distance=(a:Point,b:Point)=>delta(a[0]-b[0])**2+delta(a[1]-b[1])**2
export const radius=(w:Worm)=>14+Math.min(10,Math.sqrt(w.score)*.72)
const rnd=()=>Math.floor(Math.random()*size)
const point=():Point=>[rnd(),rnd()]
const place=(a:number)=>Math.round(wrap(a)*10)/10
export function spawn(s:World,id:string,name:string,pic:number,color:number):Worm{
 let p=point()
 for(let n=0;n<30&&s.worms.some(w=>!w.dead&&w.path.some(q=>distance(p,q)<220**2));n++)p=point()
 const a=Math.random()*Math.PI*2
 return {id,name,pic,color,angle:a,aim:a,bot:false,dead:'',score:0,kills:0,shield:2500,boost:false,energy:100,seen:s.at,
 path:Array.from({length:17},(_,i)=>[place(p[0]-i*8*Math.cos(a)),place(p[1]-i*8*Math.sin(a))])}
}
export function seed(now:number):World{
 const s:World={at:now,worms:[],food:[]}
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
 if(gap>=600)break
 }
 blue.push(best);s.food.push([...best,7])
 }
 while(s.food.length<168)s.food.push([rnd(),rnd(),Math.random()<.055?6:Math.floor(Math.random()*6)])}
export function advance(w:Worm,ms:number){
 const d=w.aim-w.angle,turn=Math.atan2(Math.sin(d),Math.cos(d))
 w.angle+=Math.max(-.006*ms,Math.min(.006*ms,turn))
 const rush=w.boost&&w.energy>0
 w.energy=Math.min(100,Math.max(0,w.energy+ms*(rush?-.042:.013)))
 if(w.energy<=0)w.boost=false
 const length=ms*(rush?.265:.158),h=w.path[0]
 const head:Point=[place(h[0]+Math.cos(w.angle)*length),place(h[1]+Math.sin(w.angle)*length)]
 const limit=Math.min(260,17+w.score*2)
 if(w.path.length<limit)w.path.push([...w.path[w.path.length-1]])
 w.path[0]=head
 let prev=head
 for(let j=1;j<w.path.length;j++){
 const p=w.path[j],x=delta(p[0]-prev[0]),y=delta(p[1]-prev[1]),l=Math.hypot(x,y)
 if(l<.001)break
 const q:Point=[place(prev[0]+x*8/l),place(prev[1]+y*8/l)]
 w.path[j]=q;prev=q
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
 w.dead=killer.name;w.seen=s.at;killer.kills++
 for(let i=0;i<w.path.length&&s.food.length<260;i+=3){
 const [x,y]=w.path[i]
 s.food.push([Math.round(wrap(x+Math.random()*20-10)),Math.round(wrap(y+Math.random()*20-10)),i%12===0?6:i%6])
 }}
}
export function tick(s:World){
 s.at+=step
 for(const w of s.worms){
 if(w.dead)continue
 w.shield=Math.max(0,w.shield-step)
 advance(w,step)
 }
 collisions(s)
 for(const w of s.worms)if(!w.dead){
 for(let i=s.food.length-1;i>=0;i--){
 const f=s.food[i]
 if(distance(w.path[0], [f[0],f[1]])<(radius(w)+(f[2]===7?28:10))**2){w.score+=f[2]===7?15:f[2]===6?5:1;s.food.splice(i,1)}
 }}
 fill(s)
}
export function simulate(s:World,now:number){
 s.worms=s.worms.filter(w=>!w.bot&&now-w.seen<(w.dead?60000:9000))
 if(now-s.at>600)s.at=now-600
 while(s.at+step<=now)tick(s)
}
