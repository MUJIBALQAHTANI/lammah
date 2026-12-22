 const keys=['one','two','three','arena-pulse','arena-impact','arena-breath','roll','bell','launch','crowd','win','pick','b-go','b-blast','b-run','b-king']
const files=new Map<string,Promise<ArrayBuffer>>()
export function warmScore(){
 if(files.size)return files
 const jobs=[...keys]
 let active=0
 const queue:Array<()=>void>=[]
 function pump(){while(queue.length&&active<2){active++;queue.shift()!()}}
 for(const k of jobs){
 const ext=keys.indexOf(k)<3?'wav':'mp3'
 const file=new Promise<ArrayBuffer>((resolve,reject)=>{
 queue.push(async()=>{
 try{
 for(let i=0;i<3;i++){
 try{
 const r=await fetch('/lammah/fx/'+k+'.'+ext,{signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error()
 resolve(await r.arrayBuffer());return
 }catch{await new Promise(done=>setTimeout(done,120*(1+i)))}
 }
 reject(new Error('audio unavailable'))
 }finally{active--;pump()}
 })
 })
 file.catch(()=>{});files.set(k,file)
 }
 pump()
 return files
}
// Short scheduling horizon keeps the score in sync with server-side fuse changes.
export function score(){
 const c=new AudioContext(),bus=c.createGain(),music=c.createGain(),lim=c.createDynamicsCompressor()
 bus.connect(lim).connect(c.destination);music.connect(bus);music.gain.value=.55
 const echo=c.createDelay(),wet=c.createGain()
 echo.delayTime.value=.21;wet.gain.value=.16;music.connect(echo).connect(wet).connect(bus)
 const buffers=new Map<string,AudioBuffer>(),playing=new Map<string,AudioBufferSourceNode>()
 let muted=false,song=true,state:any={},next=0,step=0,voiceEnd=0
 for(const [k,data] of warmScore()){
  data.then(raw=>c.decodeAudioData(raw.slice(0))).then(b=>buffers.set(k,b)).catch(()=>{})
 }
 function stop(k:string){playing.get(k)?.stop();playing.delete(k)}
 function sample(k:string,vol:number,duration=10,rate=1,delay=0){
 const buf=buffers.get(k)
 if(!buf||muted||document.hidden)return
 stop(k)
 const a=c.createBufferSource(),v=c.createGain(),t=c.currentTime+delay,len=Math.min(duration,buf.duration/rate)
 a.buffer=buf;a.playbackRate.value=rate;a.connect(v).connect(bus)
 v.gain.setValueAtTime(vol,t);v.gain.setValueAtTime(vol,t+len*.81);v.gain.linearRampToValueAtTime(0,t+len)
 a.start(t);a.stop(t+len);playing.set(k,a)
 a.onended=()=>{if(playing.get(k)===a)playing.delete(k)}
 if(k.startsWith('b-'))voiceEnd=t+len
 }
 function note(t:number,hz:number,len:number,amp:number,type:OscillatorType='triangle',end=hz,out=music){
 const osc=c.createOscillator(),gain=c.createGain()
 osc.type=type;osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+len)
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(amp,t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+len)
 osc.connect(gain).connect(out);osc.start(t);osc.stop(t+len)
 }
 const hz=(n:number)=>73.416*2**(n/12)
 function bar(t:number,i:number){
 const count=state.phase==='count',final=state.remaining===2,heat=state.heat||0
 const root=[0,-2,-4,-5][(i>>4)%4],b=i%16
 const f=hz(root)
 if(heat===2){
 // Drop the accompaniment just before the impact.
 if(!(i%4))note(t,128,.24,.3,'sine',35)
 return
 }
 if(b%4===0||b===11||heat&&b===6)note(t,160,.29,.41,'sine',36)
 if(b===4||b===12){note(t,298,.17,.14,'triangle',84);note(t,98,.29,.17,'sine',56)}
 if(!(b%2)||heat||final){
 const n=[0,12,7,12,0,12,7,12,0,7,12,7,0,12,7,19][b]
 note(t,f*2**(n/12),.32,.19)
 note(t,f*2.004*2**(n/12),.19,.031,'sawtooth')
 }
 if(!(b%8))for(const ratio of [1,1.5,2.002])note(t,ratio*f,1.4,.082,'sine')
 if(!count&&[0,3,6,10,12,14].includes(b)){
 const n=[12,13,16,19,17,16,12,19,20,19,17,13][(i>>4)%2*6+[0,3,6,10,12,14].indexOf(b)]
 note(t,hz(n+12),.49,.072);note(t,hz(n+12)*1.006,.44,.046,'sine')
 }
 }
 const timer=setInterval(()=>{
 if(muted||!song||document.hidden||!['count','play'].includes(state.phase)||c.state!=='running')return
 if(next<c.currentTime)next=c.currentTime+.012
 music.gain.setTargetAtTime(c.currentTime<voiceEnd?.25:.61,c.currentTime,.08)
 while(next<c.currentTime+.115){
 bar(next,step++);next+=15/(state.phase==='count'?120:state.heat?162:state.remaining===2?152:132)
 }
 },40)
 function speak(name:string){
 if(muted||document.hidden||!window.speechSynthesis)return
 const u=new SpeechSynthesisUtterance(name);u.lang='ar-SA';u.pitch=1.08;u.rate=1.14
 speechSynthesis.cancel();speechSynthesis.speak(u);voiceEnd=c.currentTime+1.4
 }
 function update(s:any,id:number){
 const old=state;state=s
 if(s.phase!==old.phase){
 step=0;next=0
 for(const k of playing.keys())stop(k)
 window.speechSynthesis?.cancel()
 if(s.phase==='count'){sample('roll',.28,5);sample('b-go',.75,1.95)}
 if(s.phase==='play')sample('launch',.38,1.2)
 }
 if(muted||document.hidden)return
 if(s.phase==='count'&&s.seconds!==old.seconds){
 sample('bell',.21,.45,1.25)
 if(s.seconds>0&&s.seconds<=3)sample(['','one','two','three'][s.seconds],.88)
 }
 if(s.phase==='play'){
 if(s.heat!==old.heat||old.phase!=='play'){
 stop('arena-pulse')
 if(s.heat)sample('arena-pulse',.63,2.2,s.heat===2?1.69:1.24)
 if(s.heat===2)sample('arena-breath',s.holder===id?.58:.31)
 }
 if(s.holder!==old.holder){
 stop('b-run');window.speechSynthesis?.cancel()
 if(s.event.kind!=='blast'){
 const h=s.players.find((p:any)=>p.id===s.holder)
 if(s.holder===id)sample('b-run',.78)
 else if(h)speak('القنبلة مع '+h.name)
 if(old.phase==='play')sample('pick',.32,.55,1.3)
 }
 }
 if(s.cool&&!old.cool)note(c.currentTime,330,.46,.19,'triangle',1350,bus)
 }
 if(s.event?.id!==old.event?.id&&['blast','win'].includes(s.event?.kind)){
 stop('arena-breath');stop('arena-pulse')
 sample('arena-impact',.69,2.3)
 if(s.event.kind==='win'){
 sample('crowd',.38,4,1,.32);sample('win',.44,2,1,.45)
 speak('الفائز '+s.event.name);sample('b-king',.72,3,1,2.3)
 }else sample('b-blast',.77,2.65,1,.28)
 }
 }
 function clear(){for(const key of playing.keys())stop(key);window.speechSynthesis?.cancel()}
 function visibility(){if(document.hidden){clear();void c.suspend()}else if(!muted)void c.resume()}
 document.addEventListener('visibilitychange',visibility)
 return {update,unlock(){void c.resume()},mute(v:boolean){muted=v;bus.gain.value=v?0:1;if(v)clear();else void c.resume()},
 music(v:boolean){song=v;music.gain.cancelScheduledValues(c.currentTime);music.gain.value=v?.55:0},
 reset(){state={};clear()},dispose(){clearInterval(timer);document.removeEventListener('visibilitychange',visibility);clear();void c.close()}}
}
