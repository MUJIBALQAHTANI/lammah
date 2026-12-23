import {colors,skinColors,type Trail,bound,radius,size,advance,type Worm,type Point,type World} from './engine'
export type Frame=Omit<World,"trails">&{trail?:Trail,loot?:{point:Point,value:number}[],id:string,age?:number}
export type Input={angle:number|null,boost:boolean,stick:number[]}
export function unpack(s:Frame){
 const point=(v:number):Point=>[v>>12,v&4095]
 if(typeof s.food[0]==='number')s.food=(s.food as unknown as number[]).map(v=>[v>>15,(v>>3)&4095,v&7])
 for(const w of s.worms){
 if(typeof w.path[0]!=='number')continue
 const raw=w as unknown as {length:number,tail:number,path:number[]}
 const knots=raw.path.map(point),path:Point[]=[]
 for(let i=0;i<raw.length;i++){
 const j=Math.floor(i/3),a=knots[j],b=knots[j+1]??point(raw.tail)
 const u=(i%3)/Math.max(1,Math.min(3,raw.length-1-j*3))
 path.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u])
 }
 w.path=path
 }
 return s
}
function bitmap(path:string){const i=new Image();i.src=path;return i}
export function renderer(canvas:HTMLCanvasElement,input:Input){
 const c=canvas.getContext('2d')!,dragonArt=bitmap('/lammah/dragons.jpg'),forest=bitmap('/lammah/woods.jpg'),faces=bitmap('/lammah/arab.jpg'),scales=bitmap('/lammah/scales.jpg')
 let confirmedScore=0
 let world:Frame|undefined,raf=0,last=0,since=0,focus:Point=[0,0],bonus=0,pop=0
 const bursts:{x:number,y:number,t:number,color:string}[]=[]
 const drops=['🍓','🍇','🍋','🥝','🍉','🍒','⭐','💎']
 // Keep rendering independent of packet cadence. Only the server awards points and kills.
 const corrections=new Map<string,Point>()
 const velocity:Point=[0,0]
 const history:{time:number,angle:number|null,boost:boolean}[]=[]
 let zoom=0,radarY=0,radarX=0,layoutW=0,layoutH=0
 const fruit=drops.map((icon,i)=>{
 const el=document.createElement('canvas');el.width=el.height=112
 const g=el.getContext('2d')!
 if(i===7){
 const aura=g.createRadialGradient(56,56,12,56,56,56)
 aura.addColorStop(0,'#00dfff');aura.addColorStop(.55,'#066affee');aura.addColorStop(1,'#004aff00')
 g.fillStyle=aura;g.fillRect(0,0,112,112)
 }
 g.font='58px Arial';g.textAlign='center';g.textBaseline='middle';g.shadowBlur=14;g.shadowColor=i===7?'#008cff':i===6?'#ffdb3d':colors[i];g.fillStyle='#fff';g.fillText(icon,56,56)
 return el})
 const dots=colors.map(col=>{
 const el=document.createElement('canvas');el.width=el.height=96
 const g=el.getContext('2d')!,r=g.createRadialGradient(34,24,2,48,48,45)
 r.addColorStop(0,'#ffffff');r.addColorStop(.3,col);r.addColorStop(.74,col);r.addColorStop(1,'#191342')
 g.fillStyle=r;g.beginPath();g.arc(48,48,45,0,7);g.fill()
 g.strokeStyle=col;g.lineWidth=2;g.stroke()
 return el})
 const armor=new Map<number,HTMLCanvasElement>()
 scales.onload=()=>skinColors.forEach((color,i)=>{
 const icon=document.createElement('canvas')
 icon.width=icon.height=96
 const g=icon.getContext('2d')!
 g.beginPath();g.arc(48,48,47,0,Math.PI*2);g.clip()
 const u=scales.naturalWidth/3,v=scales.naturalHeight/2
 g.drawImage(scales,i%3*u,Math.floor(i/3)*v,u,v,0,0,96,96)
 armor.set(color,icon)
 })
 const circle=(x:number,y:number,r:number,fill:string)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=fill;c.fill()}
 const ring=(x:number,y:number,r:number,col:string,l=2)=>{c.beginPath();c.arc(x,y,r,0,7);c.strokeStyle=col;c.lineWidth=l;c.stroke()}
 function animate(t:number){
 raf=requestAnimationFrame(animate)
 if(!world)return
 const dt=last?Math.max(0,Math.min(66,t-last)):0;last=t
 const self=world.worms.find(w=>w.id===world!.id)
 if(!self)return
 const W=canvas.clientWidth,H=canvas.clientHeight,d=Math.min(devicePixelRatio,1.65,Math.sqrt(2200000/Math.max(1,W*H)))
 if(canvas.width!==Math.round(W*d)||canvas.height!==Math.round(H*d)){canvas.width=Math.round(W*d);canvas.height=Math.round(H*d)}
 c.setTransform(d,0,0,d,0,0);c.fillStyle='#130d28';c.fillRect(0,0,W,H)
 // Locally predict input every frame, then bleed off server drift instead of snapping.
 const recent=history[history.length-1]
 if(!recent||recent.angle!==input.angle||recent.boost!==input.boost)
 history.push({time:t,angle:input.angle,boost:input.boost})
 while(history.length>1&&history[1].time<t-1800)history.shift()
 if(t-since<6000)for(const w of world.worms){
 if(w===self){w.aim=input.angle??w.aim;w.boost=input.boost&&w.score>0}
 if(w.dead)continue
 const error=corrections.get(w.id)
 if(error){
 // Limit drift correction below cruising speed, even after a long pause.
 const distance=Math.max(1,Math.hypot(...error))
 const speed=Math.min(w===self ? .098 : .135,distance/(w===self?230:165))
 const targetX=error[0]*speed/distance,targetY=error[1]*speed/distance
 let x=targetX*dt,y=targetY*dt
 if(w===self){
 const ease=1-Math.exp(-dt/78)
 velocity[0]+=(targetX-velocity[0])*ease
 velocity[1]+=(targetY-velocity[1])*ease
 x=velocity[0]*dt;y=velocity[1]*dt
 }
 error[0]-=x;error[1]-=y
 for(const p of w.path){p[0]=bound(p[0]+x,26);p[1]=bound(p[1]+y,26)}
 }
 advance(w,dt)
 }
 focus=self.path[0]
 const targetZoom=Math.max(W/(size-40),H/(size-40),Math.min(1.65,Math.max(.76,Math.min(W,H)/585))/(1+Math.min(.32,self.score*.0025)))
 zoom=zoom?zoom+(targetZoom-zoom)*(1-Math.exp(-dt/240)):targetZoom
 const X=W/2,Y=H/2
 c.save();c.translate(X,Y);c.scale(zoom,zoom)
 const rx=X/zoom,ry=Y/zoom
 const project=(p:Point):Point=>[p[0]-focus[0],p[1]-focus[1]]
 const left=-focus[0],top=-focus[1]
 if(forest.naturalWidth)c.drawImage(forest,left,top,size,size)
 const edge=Math.min(-left,-top,size+left,size+top)
 if(edge<=Math.max(rx,ry)+36){
 c.save()
 const near=edge<140
 c.strokeStyle=near?'#ff734e':'#32e1ff'
 c.lineWidth=12;c.shadowColor=c.strokeStyle;c.shadowBlur=16
 c.strokeRect(left,top,size,size)
 c.shadowBlur=0;c.lineWidth=3;c.strokeStyle=near?'#ffed93':'#ccffff'
 c.strokeRect(left+4,top+4,size-8,size-8)
 c.setLineDash([16,14]);c.lineDashOffset=-t*.04
 c.strokeRect(left-12,top-12,size+24,size+24)
 c.restore()
 }
 for(let a=0;a<760;a++){
 const x=a*137.73%size+left,y=a*a*91.3%size+top
 if(Math.abs(x)<rx&&Math.abs(y)<ry)circle(x,y,1.2+Math.sin(t*.002+a)*.7,'#c6bcff66')
 }
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.direction='ltr'
 for(const [a,b,n] of world.food){
 const [x,y]=project([a,b]);if(Math.abs(x)>rx+30||Math.abs(y)>ry+30)continue
 if(n===7){
 const pulse=Math.sin(t*.005+a),r=53+4*pulse
 c.drawImage(fruit[7],x-r,y-r,r*2,r*2)
 ring(x,y,34+3*pulse,'#50caff',2)
 c.save();c.font='bold 15px Arial';c.fillStyle='white';c.fillText('+15',x,y+42)
 c.font='bold 22px Arial';c.fillText('✦',x+21,y-18+5*pulse);c.restore()
 continue
 }
 const star=n===6, sz=(star?33:24)+2*Math.sin(t*.004+a)
 c.drawImage(fruit[n],x-sz,y-sz,sz*2,sz*2)
 }
 c.shadowBlur=0
 if(world.loot&&!self.dead){
 c.save();c.textAlign='center';c.textBaseline='middle';c.font='bold 14px Arial'
 for(const {point,value} of world.loot){
 const [x,y]=project(point),r=15+2*Math.sin(t*.007)
 circle(x,y,r+7,'#c646ff55')
 c.save();c.translate(x,y);c.rotate(Math.PI/4)
 c.fillStyle='#8825d6';c.strokeStyle='#ffd6ff';c.lineWidth=2
 c.fillRect(-11,-11,22,22);c.strokeRect(-11,-11,22,22)
 c.restore();c.fillStyle='white';c.fillText(String(value),x,y)
 }
 c.restore()
 }
 if(world.trail&&!self.dead){
 const trail=world.trail
 c.save()
 for(const [i,p] of trail.points.entries()){
 const [x,y]=project(p)
 if(Math.abs(x)>rx+35||Math.abs(y)>ry+35)continue
 const r=12+2*Math.sin(t*.005+i)
 circle(x,y,r+6,'#ffbf2844');circle(x,y,r,'#ffb514');ring(x,y,r,'#fff49e')
 c.fillStyle='white';c.font='bold 18px Arial';c.fillText('✦',x,y)
 }
 c.restore()
 }
 const alive=world.worms.filter(w=>!w.dead).sort((a,b)=>b.score-a.score)
 const leader=alive[0]
 function draw(w:Worm){
 const r=radius(w),col=colors[w.color],path=w.path
 c.save()
 if(w.boost){
 const [x,y]=project(path[0])
 c.save();c.translate(x,y);c.rotate(w.angle);c.strokeStyle=col;c.lineWidth=2
 for(let k=0;k<12;k++){
 const off=(t*.4+k*39)%140,side=(k%2?1:-1)*(r+6+k*2)
 c.globalAlpha=(1-off/140)*.9;c.beginPath();c.moveTo(-off,side);c.lineTo(-off-15-k*2,side);c.stroke()
 }
 c.restore();c.shadowBlur=0
 }
 const suit=w.bot?undefined:armor.get(w.color)
 for(let j=path.length-1;j>=1;j-=suit&&j>5?(r>19?4:2):r>17?2:1){
 const [x,y]=project(path[j]);if(Math.abs(x)>rx+35||Math.abs(y)>ry+35)continue
 const rad=r*(.72+.36*Math.min(1,(path.length-j)/6))
 c.drawImage(suit??dots[w.color],x-rad,y-rad,rad*2,rad*2)
 }
 c.shadowBlur=0
 const [x,y]=project(path[0])
 if(Math.abs(x)>rx+140||Math.abs(y)>ry+70){c.restore();return}
 c.translate(x,y)
 if(w.shield>0){circle(0,0,r+12,'#55eeff29');ring(0,0,r+12+Math.sin(t/98)*2,'#97f9ff')}
 if(w===self&&input.angle!=null){
 c.save();c.rotate(input.angle);c.fillStyle='#fff';c.beginPath();c.moveTo(r+16,-6);c.lineTo(r+25,0);c.lineTo(r+16,6);c.fill();c.restore()
 }
 c.shadowBlur=11;c.shadowColor=col;circle(0,0,r+4,col);c.shadowBlur=0
 if(faces.naturalWidth){
 c.save();circle(0,0,r+1,col);c.clip()
 if(w.bot&&dragonArt.naturalWidth){
 const u=dragonArt.width/3
 c.drawImage(dragonArt,w.pic*u,0,u,dragonArt.height,-r-1,-r-1,2*r+2,2*r+2)
 }else{
 const u=faces.width/4
 c.drawImage(faces,w.pic%4*u,Math.floor(w.pic/4)*u,u,u,-r-1,-r-1,2*r+2,2*r+2)}c.restore()}
 c.font='bold 16px Arial'
 const name=(w===leader&&w.score?'👑 ':'')+w.name
 c.lineWidth=5;c.strokeStyle='#0b0926';c.strokeText(name,0,-r-19);c.fillStyle=w===self?'white':col;c.fillText(name,0,-r-19);c.restore()
 }
 for(const w of alive)if(w!==self)draw(w)
 if(!self.dead)draw(self)
 for(let i=bursts.length-1;i>=0;i--){
 const b=bursts[i],f=(t-b.t)/770
 if(f>1){bursts.splice(i,1);continue}
 const [x,y]=project([b.x,b.y]);c.globalAlpha=1-f
 ring(x,y,10+f*105,b.color,3)
 for(let k=0;k<28;k++)circle(x+Math.cos(k*2.4)*f*(60+k*3),y+Math.sin(k*2.4)*f*(60+k*3),5*(1-f),k%2?b.color:'#ffde65')
 c.globalAlpha=1
 }
 if(t-pop<620){
 const f=(t-pop)/620
 c.globalAlpha=1-f
 for(let j=0;j<14;j++)circle(Math.cos(j*2.4)*80*f,Math.sin(j*2.4)*80*f,4,colors[j%10])
 c.font='bold 24px Arial';c.fillStyle='#ffdc69';c.fillText('+'+bonus,0,-48-f*55);c.globalAlpha=1
 }
 c.restore()
 if(!radarY||W!==layoutW||H!==layoutH){
 const stats=canvas.parentElement?.querySelector<HTMLElement>('.wStats')
 if(stats){
 layoutW=W;layoutH=H
 radarX=stats.offsetLeft+stats.offsetWidth
 radarY=stats.offsetTop-12
 }
 }
 const r=Math.min(54,W*.12,H*.09),mx=(radarX||W-16)-r,my=(radarY||16+2*r)-r
 c.save();c.translate(mx,my);c.rotate(t*.0015)
 const glow=c.createRadialGradient(0,0,0,0,0,r)
 glow.addColorStop(0,'#114451ef');glow.addColorStop(1,'#070c26ef')
 c.fillStyle=glow;c.beginPath();c.arc(0,0,r,0,7);c.fill()
 c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-.65,0);c.fillStyle='#44ffe723';c.fill()
 c.strokeStyle='#5bffe8';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(r,0);c.stroke();c.restore()
 ;ring(mx,my,r,'#68ffe5bb',1.6)
 ring(mx,my,r*.55,'#82dffa40',1)
 c.beginPath();c.moveTo(mx-r,my);c.lineTo(mx+r,my);c.moveTo(mx,my-r);c.lineTo(mx,my+r);c.stroke()
 // Fixed map coordinates keep distant corners and all players inside the radar.
 const half=(r-5)/Math.SQRT2,scale=2*half/size
 const mapX=(x:number)=>mx-half+x*scale,mapY=(y:number)=>my-half+y*scale
 c.strokeStyle='#9cffff99';c.lineWidth=1;c.strokeRect(mx-half,my-half,half*2,half*2)
 for(const [x,y,n] of world.food)if(n===6)circle(mapX(x),mapY(y),1,'#ffd864')
 for(const [x,y,n] of world.food)if(n===7){
 const u=mapX(x),v=mapY(y)
 ring(u,v,6+1.3*Math.sin(t*.005),'#50cbffbb',1.5)
 circle(u,v,4.5,'#006aff');ring(u,v,4,'#a2faff',1)
 circle(u-1,v-1,1.5,'white')
 }
 for(const w of alive){
 if(w===self)continue
 const x=mapX(w.path[0][0]),y=mapY(w.path[0][1])
 if(w.bot){
 c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle=colors[w.color];c.fillRect(-3,-3,6,6);c.strokeStyle='#fff';c.lineWidth=1;c.strokeRect(-3,-3,6,6);c.restore()
 }else{circle(x,y,2.7,colors[w.color]);ring(x,y,3,'#fff',.8)}
 if(w===leader)ring(x,y,7+Math.sin(t*.006),'#ffd361',1.4)
 }
 if(!self.dead)for(const {point:[x,y]} of world.loot||[]){
 circle(mapX(x),mapY(y),4,'#da61ff');ring(mapX(x),mapY(y),4,'#fff',1)
 }
 if(world.trail&&!self.dead){
 const [x,y]=world.trail.points[0]
 const u=mapX(x),v=mapY(y)
 for(const p of world.trail.points){
 const [a,b]=p;circle(mapX(a),mapY(b),1.8,'#ffbf37')
 }
 ring(u,v,8+Math.sin(t*.006)*2,'#ffe665',2)
 c.save();c.fillStyle='#fff584';c.font='bold 16px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('✦',u,v);c.restore()
 }
 c.save();c.translate(mapX(focus[0]),mapY(focus[1]));c.rotate(self.angle);c.beginPath();c.moveTo(8,0);c.lineTo(-5,-5);c.lineTo(-3,0);c.lineTo(-5,5);c.closePath();c.strokeStyle='#080626';c.lineWidth=3;c.stroke();c.fillStyle='white';c.fill();c.restore()
 if(input.stick.length){const [x,y,u,v]=input.stick;circle(x,y,48,'#ffffff22');ring(x,y,48,'#ffffff99');circle(u,v,19,'#ffffffc9')}
 }
 raf=requestAnimationFrame(animate)
 return {destroy:()=>cancelAnimationFrame(raf),set:(s:Frame,rtt=0)=>{
 const now=performance.now(),prev=world?.worms.find(w=>w.id===s.id),me=s.worms.find(w=>w.id===s.id)
 for(const w of world?.worms||[])if(!w.dead&&!s.worms.some(v=>v.id===w.id&&!v.dead))bursts.push({x:w.path[0][0],y:w.path[0][1],t:now,color:colors[w.color]})
 if(prev&&me&&me.score>confirmedScore){bonus=me.score-confirmedScore;pop=now}
 confirmedScore=me?.score??0
 corrections.clear()
 for(const w of s.worms){
 const old=world?.worms.find(o=>o.id===w.id)
 if(w.dead)continue
 // Replay recent turns instead of applying the newest aim to the entire delay.
 const lead=Math.min(950,(s.age||0)+rtt/2)
 let cursor=0
 for(let ms=lead;ms>0;ms-=20){
 if(w===me&&history.length){
 while(cursor+1<history.length&&history[cursor+1].time<=now-ms)cursor++
 const command=history[cursor]
 if(command.time<=now-ms){
 w.aim=command.angle??w.aim
 w.boost=command.boost&&w.score>0
 }
 }
 advance(w,Math.min(20,ms))
 }
 if(!old||old.dead)continue
 const dx=w.path[0][0]-old.path[0][0],dy=w.path[0][1]-old.path[0][1]
 if(now-since>6000){velocity.fill(0);continue}
 corrections.set(w.id,[dx,dy])
 if(w===me){
 // Preserve the continuous local trail; grow it naturally from confirmed score.
 w.path=old.path
 w.angle=old.angle
 w.aim=input.angle??w.aim
 continue
 }
 const n=Math.min(old.path.length,w.path.length)
 for(let j=0;j<n;j++){
 const p=w.path[j],q=old.path[j],a=Math.min(.42,j*.055)
 p[0]=bound(q[0]+(p[0]-dx-q[0])*a,26)
 p[1]=bound(q[1]+(p[1]-dy-q[1])*a,26)
 }

 }
 world=s;since=now
 }}
}
