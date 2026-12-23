// Simulation units are tenths of a scene unit.
export const outer=1450,inner=1300,extension=1700
export const axis=(y:number)=>Math.min(0,Math.max(-extension,y))
export const inJaw=(y:number)=>y < -1310
export type Point={x:number,y:number}
export type Lot=Point&{w:number,d:number,low:boolean,rest?:boolean}
export const houses:Lot[]=[],hedges:Lot[]=[]
for(let x=-1120;x<=1120;x+=320)for(let y=-1120;y<=1120;y+=320){
 const distance=Math.hypot(x,y)
 if(distance<400||distance>1160)continue
 houses.push({x,y,w:78,d:60,low:false})
 if((x+y)%640===0)hedges.push({x:x+Math.sign(x)*112,y,w:5,d:38,low:true})
}
// Jaw lies beyond the northern end of the original street grid.
for(const side of [-1,1]){
 for(const [x,y,rest] of [[22,151,0],[52,158,1],[87,149,0],[29,186,1],[66,194,0],[20,221,0],[55,231,1],[25,260,1],[48,270,0]]){
 houses.push({x:side*x*10,y:-y*10,w:78,d:60,low:false,rest:!!rest})
 if(rest)hedges.push({x:side*(x+12)*10,y:-y*10,w:5,d:38,low:true})
 }
}
const lots=houses.concat(hedges)
export function hits(a:Point,b:Point,box:Lot,pad=0){
 let lo=0,hi=1
 for(const axis of ['x','y'] as const){
 const r=(axis==='x'?box.w:box.d)+pad,u=a[axis]-box[axis],v=b[axis]-a[axis]
 if(!v){if(Math.abs(u)>=r)return false;continue}
 const p=(-r-u)/v,q=(r-u)/v
 lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))
 if(lo>=hi)return false
 }
 return true
}
export function clear(a:Point,b:Point){return !houses.some(box=>hits(a,b,box))}
export function height(start:number|undefined,t:number){
 if(!start)return 0
 const u=(t-start)/760
 return Math.max(0,144*u*(1-u))
}
export function advance(p:Point,dx:number,dy:number,radius:number,z:number){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/8))
 for(let i=0;i<n;i++){
 for(const axis of ['x','y'] as const){
 p[axis]+=(axis==='x'?dx:dy)/n
 for(const box of lots){
 if(box.low&&z>14)continue
 if(Math.abs(p.x-box.x)>=box.w+12||Math.abs(p.y-box.y)>=box.d+12)continue
 const delta=p[axis]-box[axis]
 p[axis]=box[axis]+(delta<0?-1:1)*((axis==='x'?box.w:box.d)+12)
 }
 }
 const center=axis(p.y),k=Math.max(1,Math.hypot(p.x,p.y-center)/radius);p.x/=k;p.y=center+(p.y-center)/k
 }
}
// Follow the visible corner of the first building in the pursuit corridor.
export function detour(p:Point,x:number,y:number){
 const scale=Math.min(1,260/(Math.hypot(x,y)||1)),end={x:p.x+x*scale,y:p.y+y*scale}
 const wall=houses.find(box=>hits(p,end,box,11))
 if(!wall)return {x,y}
 let best=Infinity,route={x,y}
 for(const sx of [-1,1])for(const sy of [-1,1]){
 const q={x:wall.x+sx*(wall.w+17),y:wall.y+sy*(wall.d+17)}
 const d=Math.hypot(p.x-q.x,p.y-q.y)
 if(d<6||hits(p,q,wall,10))continue
 const cost=d+Math.hypot(q.x-end.x,q.y-end.y)+(hits(q,end,wall,10)?90:0)
 if(cost<best){best=cost;route={x:q.x-p.x,y:q.y-p.y}}
 }
 return route
}
