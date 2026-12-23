import {houses,hedges,hits,clear} from './lanes'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const tau=Math.PI*2
const palette=[0xffa329,0x02b9cf,0xa151ed,0xf04732]
function texture(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 const el=document.createElement('canvas');el.width=w;el.height=h;paint(el.getContext('2d')!)
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
function streets(c:CanvasRenderingContext2D){
 c.scale(6.4,6.4);c.translate(160,160)
 c.fillStyle='#dfaf77';c.fillRect(-160,-160,320,320)
 for(let i=-160;i<160;i+=2)for(let j=-160;j<160;j+=2){
 c.fillStyle=(i+j)%4?'#ebc18e':'#f2cb9a';c.fillRect(i,j,1.96,1.96)
 }
 for(let turn=0;turn<2;turn++){
 for(let j=-4;j<=4;j++){
 const offset=j*32,width=j%2?8:12
 c.fillStyle='#faf0c3';c.fillRect(offset-width/2-.6,-160,width+1.2,320)
 c.fillStyle=j%2?'#796960':'#575364';c.fillRect(offset-width/2,-160,width,320)
 for(let k=-156;k<160;k+=4){
 if(Math.abs(k%32)<7||Math.abs(k%32)>24)continue
 c.fillStyle='#ffda79';c.fillRect(offset-.16,k,.32,2)
 }
 }
 c.rotate(Math.PI/2)
 }
 for(const b of houses){
 c.fillStyle='#bc9169';c.fillRect(b.x/10-9.1,b.y/10-7.6,18.2,15.2)
 c.fillStyle='#6b423c55';c.fillRect(b.x/10-6,b.y/10-6,18,14)
 }
 for(const [w,col] of [[15,'#805341'],[14.4,'#fff2c1'],[13,'#575364']] as const){
 c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.arc(0,0,31,0,tau);c.stroke()
 for(let i=0;i<2;i++){c.fillStyle=col;c.fillRect(-w/2,-64,w,128);c.rotate(Math.PI/2)}
 }
 c.strokeStyle='#ffcf58';c.lineWidth=.19
 for(const r of [25.2,36.8]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.strokeStyle='#fff9e2';c.setLineDash([1.8,1.5]);c.beginPath();c.arc(0,0,31,0,tau);c.stroke();c.setLineDash([])
 for(let i=0;i<4;i++){
 c.fillStyle='#575364';c.fillRect(-6.5,0,13,64)
 c.fillStyle='#f8e4c4'
 for(let z=10;z<64;z+=4)c.fillRect(-.12,z,.24,2.1)
 for(let x=-5.8;x<6;x+=1.2)for(const z of [10,21,39])c.fillRect(x,z,.65,2.3)
 c.rotate(Math.PI/2)
 }
 c.fillStyle='#353447';c.beginPath();c.arc(0,0,9,0,tau);c.fill()
 c.strokeStyle='#efac4d';c.lineWidth=.23
 for(const r of [8,8.6]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 for(let i=0;i<4;i++){
 c.fillStyle='#f3e1ae';c.fillRect(8.2,8.2,9,7)
 c.fillStyle='#78ab51';c.fillRect(8.6,8.6,8.2,6.2)
 c.fillStyle='#9abc54'
 for(let j=0;j<4;j++)c.fillRect(8.6+2*j,8.6,1,6.2)
 c.rotate(Math.PI/2)
 }
 for(let i=0;i<12000;i++){
 c.fillStyle=i%2?'#fff2':'#19203419';c.fillRect(Math.random()*128-64,Math.random()*128-64,.09,.08)
 }
 for(let i=0;i<2;i++){c.strokeRect(-5,-5,10,10);c.rotate(Math.PI/4)}
}
export function mount(canvas:HTMLCanvasElement,overlay:HTMLCanvasElement,state:any,me:any,yaw:any,manual:any){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.1,270),ctx=overlay.getContext('2d')!
 scene.fog=new T.FogExp2(0xffdba5,.008)
 scene.add(new T.HemisphereLight(0xfff6e9,0xffcab3,1.85))
 const sun=new T.DirectionalLight(0xffe6b5,2.1);sun.position.set(-40,50,12);scene.add(sun)
 const geo={cube:new T.BoxGeometry(),round:new RoundedBoxGeometry(1,1,1,2,.14),ball:new T.SphereGeometry(.5,16,12),tube:new T.CylinderGeometry(.5,.5,1,12),leaf:new T.IcosahedronGeometry(.5,0)}
 const mats=new Map<number,T.MeshLambertMaterial>()
 function mesh(parent:T.Object3D,k:keyof typeof geo,col:number,x:number,y:number,z:number,w:number,h:number,d:number){
 if(!mats.has(col))mats.set(col,new T.MeshLambertMaterial({color:col}))
 const obj=new T.Mesh(geo[k],mats.get(col));obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);return obj
 }
 const floor=new T.Mesh(new T.PlaneGeometry(320,320),new T.MeshLambertMaterial({map:texture(2048,2048,streets)}))
 floor.rotation.x=-Math.PI/2;scene.add(floor)
 const sand=new T.Mesh(new T.CircleGeometry(265,96),new T.MeshLambertMaterial({color:0xe2a468}))
 sand.rotation.x=-Math.PI/2;sand.position.y=-.1;scene.add(sand)
 const town=new T.Group()
 for(let i=0;i<72;i++){
 const a=i*tau/72,h=6+(i*7)%10,r=167+i%3*5,x=Math.sin(a)*r,z=Math.cos(a)*r
 const block=mesh(town,'cube',[0xc37b45,0xeda466,0xdda062,0xf0bb7a][i%4],x,h/2,z,16,h,13)
 block.rotation.y=a
 mesh(town,'cube',0xffd99e,x,h,z,16.6,.6,13.5).rotation.y=a
 for(const dx of [-4,0,4]){
 mesh(town,'cube',0x554247,x-6.6*Math.sin(a)+dx*Math.cos(a),h-3,z-6.6*Math.cos(a)-dx*Math.sin(a),2.4,2.7,.3).rotation.y=a
 }
 }
 function house(a:number,i:number){
 const group=new T.Group();town.add(group)
 const b=houses[i]
 group.position.set(b.x/10,0,b.y/10);group.rotation.y=a
 group.scale.set(1.2,1,1.28);group.userData.house=i
 const wall=[0xc7804a,0xf6c98b,0xe39e62,0xffdcad][i%4],h=7+((i*7)%4)*2
 const box=(col:number,x:number,y:number,z:number,w:number,dy:number,d:number)=>mesh(group,'cube',col,x,y,z,w,dy,d)
 box(wall,0,h/2,0,13,h,9)
 box(0xffe7bb,0,h,0,13.5,.48,9.4)
 for(let j=-6;j<=6;j+=2)box(wall,j,h+.58,-4,1.35,.91,.95)
 box(0x65352c,0,2,-4.6,2.7,4,.3)
 box(0xffdc99,0,4.3,-4.9,3.7,.45,1.3)
 for(const x of [-4.6,4.6])for(let y=2.5;y<h-1;y+=4){
 box(0x924727,x,y,-4.57,2.6,2.8,.25)
 box(i%3?0x24546b:0xffc94b,x,y,-4.75,2.15,2.35,.14)
 box(0xfbe5aa,x,y,-4.86,.14,2.35,.13)
 box(0xffdeab,x,y-1.3,-4.9,2.9,.25,.8)
 }
 for(const side of [-1,1]){
 for(const offset of [-2.1,2.1]){
 box(0x734326,side*6.54,h*.6,offset,.18,2.7,1.78)
 box(0x31616b,side*6.66,h*.6,offset,.13,2.29,1.44)
 box(0xffdfaa,side*6.72,h*.6-1.28,offset,.39,.18,2.12)
 }
 box(0x734326,side*3.6,h*.6,4.57,2.7,2.65,.2)
 box(0x31516a,side*3.6,h*.6,4.72,2.39,2.28,.14)
 box(0xffdc99,side*3.6,h*.6,4.85,.18,2.32,.11)
 box(0xffe6bb,side*3.6,h*.6-1.3,4.78,2.9,.23,.48)
 }
 if(i%3===0)for(let j=-5;j<=5;j++)box(j%2?0x128c88:0xfff1c5,j,4.9,-5.5,1,.38,2.4).rotation.x=-.22
 }
 function palm(x:number,z:number,h:number){
 mesh(town,'tube',0x92512a,x,h/2,z,.61,h,.6)
 for(let j=0;j<10;j++){
 const a=j*tau/10+h,r=j%2?1.84:1.48
 const l=mesh(town,'leaf',[0x187657,0x68ad32,0x339449][j%3],x+Math.sin(a)*r,h+(j%2?-.2:.8),z+Math.cos(a)*r,1.5,.74,5)
 l.rotation.order='YXZ';l.rotation.y=a;l.rotation.x=j%2?.26:-.55
 }
 for(let j=0;j<3;j++)mesh(town,'ball',0xdb7a19,x+Math.sin(j*2)*.55,h-.65,z+Math.cos(j*2)*.55,.55,1,.52)
 }
 houses.forEach((b,i)=>{
 const x=b.x/10,z=b.y/10
 house(z<0?Math.PI:0,i)
 palm(x-8.5,z+6,6+i%5)
 if(i%2===0){
 mesh(town,'tube',0x393549,x+8,3,z-7,.18,6,.18)
 mesh(town,'cube',0xffe6a0,x+8,6,z-7,.74,1.2,.74)
 mesh(town,'cube',0x2b364c,x+8,6.7,z-7,1,.25,1)
 }
 })
 for(const b of hedges){
 mesh(town,'cube',0xb57441,b.x/10,.39,b.y/10,1,.78,7.6)
 mesh(town,'cube',0x488c3b,b.x/10,1.05,b.y/10,1.1,.7,7.6)
 }
 for(let i=0;i<56;i++)palm(151*Math.cos(i*tau/56),151*Math.sin(i*tau/56),7+i%6)
 // Batch scenery so mobile GPUs draw each shape and material once.
 town.updateMatrixWorld(true)
 const pieces=houses.map(()=>[] as {m:T.InstancedMesh,i:number,mat:T.Matrix4}[])
 const hidden=new Set<number>(),empty=new T.Matrix4().makeScale(0,0,0)
 const batches=new Map<string,T.Mesh[]>()
 town.traverse(o=>{if(o instanceof T.Mesh){const key=o.geometry.uuid+o.material.uuid;if(!batches.has(key))batches.set(key,[]);batches.get(key)!.push(o)}})
 for(const list of batches.values()){
 const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
 list.forEach((o,i)=>{
 m.setMatrixAt(i,o.matrixWorld)
 const id=o.parent?.userData.house
 if(id!==undefined)pieces[id].push({m,i,mat:o.matrixWorld})
 });scene.add(m)
 }
 const sign=texture(768,208,c=>{
 c.fillStyle='#086457';c.fillRect(0,0,768,208);c.lineWidth=8;c.strokeStyle='white';c.strokeRect(7,7,754,194)
 c.fillStyle='white';c.textAlign='center';c.font='bold 95px Arial';c.fillText('المزاحمية',384,110)
 c.font='bold 44px Arial';c.fillText('AL MUZAHIMIYAH',384,171)
 })
 for(let i=0;i<4;i++){
 const g=new T.Group();scene.add(g);g.rotation.y=i*Math.PI/2
 const plate=new T.Mesh(new T.PlaneGeometry(16,4.4),new T.MeshBasicMaterial({map:sign}))
 plate.position.set(0,10,-58);g.add(plate)
 for(const x of [-7,7])mesh(g,'tube',0x394651,x,5,-58.3,.36,10,.36)
 }
 const badges=new T.TextureLoader().load('/lammah/avatars.jpg')
 badges.colorSpace=T.SRGBColorSpace
 const shadeMap=texture(128,128,c=>{
 const grad=c.createRadialGradient(64,64,8,64,64,64)
 grad.addColorStop(0,'#221833ac');grad.addColorStop(1,'#22183300')
 c.fillStyle=grad;c.fillRect(0,0,128,128)
 })
 const shade=new T.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false})
 const line=new T.Mesh(new T.RingGeometry(.98,1,128),new T.MeshBasicMaterial({color:0x22fdea,side:T.DoubleSide}))
 line.rotation.x=-Math.PI/2;line.position.y=.06;scene.add(line)
 const figures=new Map<number,ReturnType<typeof person>>()
 function person(p:any){
 const root=new T.Group(),body=new T.Group();scene.add(root);root.add(body)
 const col=palette[p.suit],dark=0x251d3a,skin=[0xc57747,0xfdba7c,0xf3a768,0x914e39][p.pic%4]
 const hair=[0x39202b,0x753c24,0x201629,0x4c2819][p.pic%4]
 const part=(k:keyof typeof geo,c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>mesh(body,k,c,x,y,z,w,h,d)
 const shadow=new T.Mesh(new T.PlaneGeometry(4.6,3.1),shade)
 shadow.rotation.x=-Math.PI/2;shadow.position.set(.5,.085,.1);root.add(shadow)
 const ring=new T.Mesh(new T.RingGeometry(1.33,1.49,42),new T.MeshBasicMaterial({color:0x47faff}))
 ring.rotation.x=-Math.PI/2;ring.position.y=.12;ring.visible=p.id===me.current;root.add(ring)
 part('round',col,0,2.23,0,1.74,1.75,1.12)
 part('round',dark,0,1.48,0,1.67,.29,1.12)
 part('round',skin,0,3.98,0,1.94,1.78,1.72)
 part('round',hair,0,4.65,0,2.04,.76,1.84)
 part('round',hair,0,4.07,-.74,1.96,1.29,.43)
 part('round',col,0,4.98,0,2.1,.43,1.91)
 part('round',dark,0,4.86,.89,2.2,.14,.87)
 part('round',dark,0,2.26,-.68,1.22,1.33,.58)
 const badge=badges.clone();badge.repeat.set(.237,.237);badge.offset.set((p.pic%4)*.25+.006,.756-Math.floor(p.pic/4)*.25)
 const emblem=new T.Mesh(new T.CircleGeometry(.48,24),new T.MeshBasicMaterial({map:badge}))
 emblem.position.set(0,2.28,-.99);emblem.rotation.y=Math.PI;body.add(emblem)
 part('round',0xffd277,0,1.8,-.97,.67,.06,.07)
 part('round',0xffdfa2,0,2.56,.57,.5,.5,.08).rotation.z=.785
 part('round',0xffedcd,0,4.1,-.94,1.63,.11,.12)
 part('round',0x712531,0,3.62,.87,.38,.075,.06)
 if(p.pic>=12)for(const x of [-.72,.72])part('ball',hair,x,5.22,0,.68,.78,.64)

 const limbs:T.Group[]=[]
 for(const s of [-1,1]){
 part('ball',dark,.41*s,4.03,.86,.24,.35,.11)
 part('ball',0xffffff,.41*s,4.1,.92,.08,.08,.04)
 part('ball',skin,.94*s,3.9,0,.32,.48,.44)
 const leg=new T.Group(),arm=new T.Group();body.add(leg,arm);limbs.push(leg,arm)
 leg.position.set(s*.43,1.4,0);arm.position.set(s*1.15,2.92,0)
 mesh(leg,'round',dark,0,-.52,0,.72,1.12,.78)
 mesh(leg,'round',0xfff5e1,0,-1.12,.13,.81,.5,1.14)
 mesh(arm,'round',col,0,-.44,0,.61,1.06,.84)
 mesh(arm,'round',skin,0,-1.07,0,.58,.62,.7)
 }
 const bomb=new T.Group();body.add(bomb);bomb.position.y=6.25
 mesh(bomb,'ball',0x31173a,0,0,0,1.98,1.98,1.98)
 mesh(bomb,'ball',0xffe494,-.36,.53,-.73,.23,.32,.22)
 mesh(bomb,'tube',0xff9229,0,.96,0,.62,.39,.62)
 mesh(bomb,'ball',0xff4b1f,0,1.42,0,.48,.48,.48)
 root.position.set(p.x/10,0,p.y/10);body.rotation.y=Math.atan2(-p.x,-p.y)
 return {root,body,limbs,bomb,shadow,step:0}
 }
 let w=0,h=0,raf=0,prev=performance.now(),first=true,lastEvent=0,burst=0,bx=0,bz=0
 const ground=new T.Vector3(),v=new T.Vector3(),focus=new T.Vector3()
 function draw(t:number){
 raf=requestAnimationFrame(draw)
 const s=state.current
 if(s.phase!=='play'||!s.players.length)return
 const dt=Math.min(60,t-prev);prev=t
 if(w!==canvas.clientWidth||h!==canvas.clientHeight){
 w=canvas.clientWidth;h=canvas.clientHeight
 if(!w||!h)return
 const scale=Math.min(devicePixelRatio,1.6,Math.sqrt(1800000/(w*h)))
 renderer.setPixelRatio(scale);renderer.setSize(w,h,false)
 overlay.width=w*scale;overlay.height=h*scale;ctx.setTransform(scale,0,0,scale,0,0)
 camera.aspect=w/h;camera.fov=w<h?69:57;camera.updateProjectionMatrix()
 }
 const player=s.players.find((p:any)=>p.id===me.current)||s.players.find((p:any)=>p.id===s.holder)||s.players[0]
 if(first){yaw.current=Math.atan2(player.x,player.y);first=false;focus.set(player.x/10,0,player.y/10)}
 const tracked=figures.get(player.id)
 if(tracked&&t>manual.current){
 const delta=tracked.body.rotation.y+Math.PI-yaw.current
 yaw.current+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt/165))
 }
 const sn=Math.sin(yaw.current),cs=Math.cos(yaw.current)
 canvas.style.backgroundPosition=(50-yaw.current*25)+'% 74%'
 for(const [id,f] of figures)f.root.visible=false
 for(const p of s.players){
 if(!figures.has(p.id))figures.set(p.id,person(p))
 const f=figures.get(p.id)!,pos=f.root.position
 f.root.visible=true
 const dx=p.x/10-pos.x,dz=p.y/10-pos.z,dist=Math.hypot(dx,dz)
 const a=1-Math.exp(-dt/59)
 pos.x+=dx*a;pos.z+=dz*a
 if(dist>.09){
 const turn=Math.atan2(dx,dz)-f.body.rotation.y
 f.body.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*.02)
 f.step+=Math.min(1,dist*a*.8)
 }
 const swing=Math.sin(f.step)*Math.min(1,dist)*.88
 f.limbs.forEach((l,i)=>l.rotation.x=(i===0||i===3?1:-1)*swing)
 const lift=(p.z||0)/10
 f.body.position.y+=(lift+Math.abs(swing)*.27-f.body.position.y)*Math.min(1,dt/45)
 f.shadow.scale.setScalar(1-lift*.13)
 if(lift>.4){f.limbs[0].rotation.x=-.8;f.limbs[3].rotation.x=-1.35}
 f.bomb.visible=p.id===s.holder
 f.bomb.scale.setScalar(.95+Math.sin(t*.012)*.1)
 }
 focus.lerp(figures.get(player.id)!.root.position,1-Math.exp(-dt/38))
 const back=w<h?15:13
 camera.position.set(focus.x+sn*back,11.4,focus.z+cs*back)
 camera.lookAt(focus.x-sn*7,1.6,focus.z-cs*7)
 const eye={x:camera.position.x*10,y:camera.position.z*10}
 const hero={x:focus.x*10,y:focus.z*10}
 // Hide only buildings between the chase camera and its subject.
 houses.forEach((lot,index)=>{
 const occluded=hits(eye,hero,lot,8)
 if(occluded===hidden.has(index))return
 if(occluded)hidden.add(index);else hidden.delete(index)
 for(const part of pieces[index]){
 part.m.setMatrixAt(part.i,occluded?empty:part.mat)
 part.m.instanceMatrix.needsUpdate=true
 }
 })
 line.scale.setScalar(s.radius/10);line.material.color.setHex(s.heat===2?0xff5629:0x4affff)
 for(const f of figures.values()){
 if(f.root.visible&&f.root.position.distanceTo(ground.copy(camera.position).setY(0))<7)f.root.visible=false
 }
 renderer.render(scene,camera)
 ctx.clearRect(0,0,w,h);ctx.textAlign='center';ctx.font='bold 14px Arial';ctx.direction='rtl'
 const r=Math.min(55,h*.112,w*.115),mx=w-r-14,my=r+(h<490?55:98)
 function dot(x:number,y:number,r:number,col:string){ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=col;ctx.fill()}
 dot(mx,my,r+2,'#ffdc8f');dot(mx,my,r,'#141a36da')
 ctx.save();ctx.translate(mx,my);ctx.rotate(yaw.current)
 const mapScale=(r-6)/s.radius
 ctx.fillStyle='#e1be916b'
 for(const lot of houses)ctx.fillRect((lot.x-lot.w)*mapScale,(lot.y-lot.d)*mapScale,lot.w*2*mapScale,lot.d*2*mapScale)
 ctx.restore()
 ctx.strokeStyle='#ffffff45';ctx.lineWidth=1.5
 ctx.beginPath();ctx.arc(mx,my,r*.66,0,tau);ctx.stroke()
 ctx.beginPath();ctx.moveTo(mx-r,my);ctx.lineTo(mx+r,my);ctx.moveTo(mx,my-r);ctx.lineTo(mx,my+r);ctx.stroke()
 for(const p of s.players){
 const f=figures.get(p.id)!,pos=f.root.position,b=p.id===s.holder
 const self=p.id===me.current
 v.copy(pos);v.y=(b?8.6:5.9)+f.body.position.y;v.project(camera)
 if(f.root.visible&&clear(hero,p)&&v.z<1&&v.z>-1&&Math.abs(v.x)<1){
 const y=(1-v.y)*h/2
 const label=(b?'💣 ':'')+(self?'أنت':p.name)+(p.fx>=0?' '+['⚡','❄️','🛡️','👻','🧊'][p.fx]:'')
 const width=ctx.measureText(label).width+20
 const x=T.MathUtils.clamp((1+v.x)*w/2,width/2+3,w-width/2-3)
 ctx.fillStyle=b?'#ab213b':self?'#0e797d':'#1b1832dc'
 ctx.beginPath();ctx.roundRect(x-width/2,y-17,width,24,9);ctx.fill()
 ctx.fillStyle='white';ctx.fillText(label,x,y)
 }
 const k=(r-6)/(s.radius/10)
 dot(mx+(pos.x*cs-pos.z*sn)*k,my+(pos.x*sn+pos.z*cs)*k,b?5:3.4,b?'#ff5444':self?'#30fafa':'#ffdf91')
 }
 if(s.event?.kind==='blast'&&s.event.id!==lastEvent){lastEvent=s.event.id;burst=t;bx=s.event.x/10;bz=s.event.y/10}
 if(burst&&t-burst<850){
 v.set(bx,2,bz).project(camera)
 if(v.z<1){
 const u=(t-burst)/850
 ctx.globalAlpha=1-u
 for(let i=0;i<40;i++)dot((1+v.x)*w/2+Math.sin(i*9)*u*(64+i*3),(1-v.y)*h/2+Math.cos(i*9)*u*(64+i*3),14*(1-u),i%2?'#fff679':'#ff5311')
 ctx.globalAlpha=1
 }}
 }
 raf=requestAnimationFrame(draw)
 return ()=>{cancelAnimationFrame(raf);scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();if(o instanceof T.InstancedMesh)o.dispose()}});badges.dispose();renderer.dispose()}
}
