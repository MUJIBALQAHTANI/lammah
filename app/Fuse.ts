import * as T from 'three'

// A single effect follows the server's current carrier. Sparks stay in world space.
export function ignite(scene:T.Scene,camera:T.Camera,terrain:(x:number,z:number)=>number){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const curve=new T.CubicBezierCurve3(new T.Vector3(0,1.05,0),new T.Vector3(0,1.82,0),new T.Vector3(.58,1.47,.05),new T.Vector3(.84,2,.12))
 const wick=new T.Mesh(new T.TubeGeometry(curve,32,.081,8),new T.MeshLambertMaterial({color:0x6b3821}))
 const ember=new T.Mesh(new T.SphereGeometry(.14,10,8),new T.MeshBasicMaterial({color:0xffec81}))
 const fire=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{time:{value:0}},
 vertexShader:`varying vec2 v;
 void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform float time;
 float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 vec4 d=dot(i,vec2(127.1,311.7))+vec4(0.,127.1,311.7,438.8);
 vec4 h=fract(sin(d)*43758.545);
 return mix(mix(h.x,h.y,u.x),mix(h.z,h.w,u.x),u.y);
 }
 void main(){
 vec2 p=vec2((v.x-.5)*2.,v.y);
 float t=time;
 float n=noise(vec2(p.x*3.,p.y*4.-t*4.))+.45*noise(vec2(p.x*7.,p.y*9.-t*8.));
 p.x+=p.y*(.19*sin(9.*p.y-5.*t)+.18*sin(2.7*t));
 float f=1.-length(vec2(p.x*1.85,p.y*1.6))+(n-.72)*(.28+p.y*.87);
 f-=max(0.,.19-p.y)*4.1;
 float a=smoothstep(-.18,.14,f)*smoothstep(0.,.08,p.y)*(1.-smoothstep(.83,1.,p.y));
 vec3 col=mix(vec3(1.,.16,.008),vec3(1.,.77,.05),smoothstep(.02,.52,f));
 col=mix(col,vec3(1.,1.,.88),smoothstep(.43,.74,f));
 gl_FragColor=vec4(col,a);
 }`
 }))
 const tex=document.createElement('canvas');tex.width=tex.height=64
 const c=tex.getContext('2d')!,gradient=c.createRadialGradient(32,32,0,32,32,32)
 gradient.addColorStop(0,'#fff');gradient.addColorStop(.3,'#ffffff91');gradient.addColorStop(1,'#ffffff00')
 c.fillStyle=gradient;c.fillRect(0,0,64,64)
 const soft=new T.CanvasTexture(tex)
 function cloud(color:number,add=false){
 return new T.MeshBasicMaterial({color,map:soft,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending})
 }
 const halo=new T.Mesh(new T.PlaneGeometry(),cloud(0xff5709,true))
 const smoke=new T.InstancedMesh(new T.PlaneGeometry(),cloud(0x413743),14)
 smoke.material.opacity=.36
 const sparks=new T.InstancedMesh(new T.SphereGeometry(1,5,4),new T.MeshBasicMaterial({color:0xffffff}),80)
 sparks.frustumCulled=smoke.frustumCulled=false
 const light=new T.PointLight(0xff7523,12,10,1.65)
 const flash=new T.Mesh(new T.PlaneGeometry(),cloud(0xff9622,true))
 const wave=new T.Mesh(new T.RingGeometry(.96,1,64),new T.MeshBasicMaterial({color:0xffb844,transparent:true,depthWrite:false,side:T.DoubleSide}))
 wave.rotation.x=-Math.PI/2
 scene.add(wick,ember,fire,halo,smoke,sparks,light,flash,wave)
 const dummy=new T.Object3D(),col=new T.Color(),tip=new T.Vector3(),impact=new T.Vector3()
 const pool=Array.from({length:94},()=>({p:new T.Vector3(),v:new T.Vector3(),age:10,life:1}))
 let spark=0,puff=0,last=0,blast=-5000,remaining=1,smokeTime=0,sparkTime=0
 function emit(i:number,origin:T.Vector3,force:number){
 const q=pool[i],a=Math.random()*Math.PI*2,speed=(.26+Math.random())*force
 q.p.copy(origin);q.age=0
 q.life=i>=80?1.28:force>10?.85:.25+Math.random()*.35
 q.v.set(Math.cos(a)*speed,(.42+Math.random()*1.32)*force,Math.sin(a)*speed)
 }
 return (t:number,dt:number,s:any,bomb?:T.Group)=>{
 const heat=s.heat||0,sec=dt*.001
 if(s.event?.kind==='blast'&&s.event.id!==last){
 last=s.event.id;blast=t;remaining=1;impact.set(s.event.x/10,3+terrain(s.event.x/10,s.event.y/10),s.event.y/10)
 for(let i=0;i<(reduced?12:64);i++)emit(spark++%80,impact,16)
 for(let i=0;i<8;i++)emit(80+puff++%14,impact,3)
 }
 const u=(t-blast)/850
 flash.visible=wave.visible=u<1&&!reduced
 if(u<1){
 flash.position.copy(impact);flash.quaternion.copy(camera.quaternion);flash.scale.setScalar(9+u*18);flash.material.opacity=(1-u)**3
 wave.position.set(impact.x,impact.y-2.84,impact.z);wave.scale.setScalar(.1+u*14);wave.material.opacity=(1-u)*.9
 }
 const on=!!bomb
 wick.visible=ember.visible=fire.visible=halo.visible=light.visible=on
 if(bomb){
 remaining+=([1,.66,.28][heat]-remaining)*Math.min(1,dt*.004)
 wick.geometry.setDrawRange(0,Math.ceil(remaining*32)*48)
 bomb.updateWorldMatrix(true,false)
 bomb.matrixWorld.decompose(wick.position,wick.quaternion,wick.scale)
 curve.getPointAt(remaining,tip).applyMatrix4(bomb.matrixWorld)
 ember.position.copy(tip);light.position.copy(tip);halo.position.copy(tip)
 const flicker=reduced?1:1+.09*Math.sin(t*.03)+.045*Math.sin(t*.069)
 const size=(1.38+heat*.42)*flicker
 light.intensity=(13+heat*8)*flicker
 halo.quaternion.copy(camera.quaternion);halo.scale.setScalar(size*2.5);halo.material.opacity=.64
 fire.material.uniforms.time.value=t*.001
 fire.position.copy(tip);fire.position.y+=size*.42;fire.quaternion.copy(camera.quaternion)
 fire.scale.set(size*.74,size*1.42,1)
 sparkTime+=sec*(reduced?5:20+heat*18);smokeTime+=sec*8
 while(sparkTime>=1){emit(spark++%80,tip,3+heat);sparkTime--}
 while(smokeTime>=1){emit(80+puff++%14,tip,1.8);smokeTime--}
 }
 let ns=0,nm=0
 for(let i=0;i<pool.length;i++){
 const q=pool[i];q.age+=sec
 const a=q.age/q.life
 if(a>=1)continue
 q.p.addScaledVector(q.v,sec);dummy.position.copy(q.p)
 if(i>=80){
 dummy.scale.setScalar((.5+a*2.9)*Math.min(1,(1-a)*4));dummy.quaternion.copy(camera.quaternion);dummy.updateMatrix()
 smoke.setMatrixAt(nm,dummy.matrix);smoke.setColorAt(nm++,col.setScalar(.24+a*.76))
 }else{
 q.v.y-=sec*19
 dummy.quaternion.setFromUnitVectors(up,dir.copy(q.v).normalize())
 const r=(1-a)*.06
 dummy.scale.set(r,r*(2+q.v.length()*.45),r);dummy.updateMatrix()
 sparks.setMatrixAt(ns,dummy.matrix);sparks.setColorAt(ns++,col.setRGB(1,(1-a)**2,.1*(1-a)))
 }
 }
 smoke.count=nm;sparks.count=ns
 for(const m of [smoke,sparks]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
}
const up=new T.Vector3(0,1,0),dir=new T.Vector3()
