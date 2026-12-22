'use client'
import {useEffect,useRef,useState} from 'react'
const clips=['launch','pick','roll','bell','hit','win','crowd']
const lines='start ready five three two one naif rayan moajeb winner draw timeout nice startB readyB naifB rayanB moajebB drawB'.split(' ')
const recordings:Record<string,string>={'نايف':'naif','نائف':'naif','ريان':'rayan','معجب':'moajeb',naif:'naif',nayef:'naif',rayan:'rayan',rayyan:'rayan',moajeb:'moajeb'}
function mixer(){
 const ctx=new AudioContext(),master=ctx.createGain(),active=new Map<AudioBufferSourceNode,boolean>()
 master.connect(ctx.destination)
 let epoch=0,spoken=0,quiet=false,reading=false
 const speech=window.speechSynthesis
 speech?.getVoices()
 const buffers=new Map<string,Promise<AudioBuffer|undefined>>()
 for(const n of [...lines,...clips,'roar','chant','brass','anthem']){
 buffers.set(n,fetch('/lammah/fx/'+n+(lines.includes(n)?'.wav':'.mp3')).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).catch(()=>undefined))
 }
 function hush(){
 spoken++;active.forEach((v,s)=>{if(v)s.stop()})
 if(reading)speech?.cancel()
 reading=false
 }
 function stop(){epoch++;hush();active.forEach((_,s)=>s.stop())}
 async function play(n:string,level:number,duration=10,rate=1,delay=0,offset=0){
 const talk=lines.includes(n)
 if(talk)hush()
 const e=epoch,seq=spoken,requested=performance.now(),b=await buffers.get(n)
 if(!b||e!==epoch||(talk&&spoken!==seq)||ctx.state!=='running'||document.hidden)return
 const elapsed=(performance.now()-requested)/1000
 if(elapsed>delay+(talk?.85:.65))return
 const src=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime+Math.max(0,delay-elapsed)
 src.buffer=b;src.playbackRate.value=rate
 const len=Math.min(duration,(b.duration-offset)/rate)
 gain.gain.setValueAtTime(level,t);gain.gain.setValueAtTime(level,t+len*(talk?.97:.72));gain.gain.linearRampToValueAtTime(0,t+len)
 src.connect(gain).connect(master);active.set(src,talk);src.onended=()=>active.delete(src)
 src.start(t,offset);src.stop(t+len)
 return {seq,ms:(t-ctx.currentTime+len)*1000}
 }
 async function champion(name:string,round:number){
 const clean=name.trim().toLowerCase().replace(/[\u064b-\u065f\u0640]/g,'')
 const recorded=Object.hasOwn(recordings,clean)?recordings[clean]:null
 if(recorded)return play(recorded+(round%2?'':'B'),1,10,1,.16)
 const voice=speech?.getVoices().find(v=>v.localService&&/^ar[-_]/i.test(v.lang))
 if(!voice||!name)return play('nice',1,10,1,.16)
 const cue=await play('winner',1,10,1,.16)
 if(!cue)return
 window.setTimeout(()=>{
 if(cue.seq!==spoken||document.hidden)return
 const u=new SpeechSynthesisUtterance(name)
 u.voice=voice;u.lang=voice.lang;u.volume=quiet?.45:1;u.rate=.96
 reading=true;speech.speak(u)
 },cue.ms)
 }
 return {ctx,play,stop,champion,duck:(v:boolean)=>{quiet=v;master.gain.setTargetAtTime(v?.34:.74,ctx.currentTime,.06)}}
}
type Props={winner:string,round:number,result:number,live:boolean,left:number,chosen:boolean}
export default function Effects(p:Props){
 const [on,toggle]=useState(false),m=useRef<ReturnType<typeof mixer>|null>(null),prev=useRef<Props|null>(null)
 function unlock(){
 if(!window.AudioContext||localStorage.fx==='off')return
 if(!m.current){m.current=mixer();m.current.duck(!!document.querySelector('.sound button:nth-child(2)'))}
 void m.current.ctx.resume();toggle(true)
 }
 useEffect(()=>{
 function enable(e:Event){if(!(e.target as Element)?.closest('.fx'))unlock()}
 function visibility(){if(document.hidden)m.current?.stop()}
 const obs=new MutationObserver(()=>m.current?.duck(!!document.querySelector('.sound button:nth-child(2)')))
 const area=document.querySelector('main');if(area)obs.observe(area,{childList:true,subtree:true})
 document.addEventListener('click',enable,true);document.addEventListener('visibilitychange',visibility)
 return()=>{obs.disconnect();document.removeEventListener('click',enable,true);document.removeEventListener('visibilitychange',visibility);void m.current?.ctx.close();m.current=null}
 },[])
 useEffect(()=>{
 const last=prev.current;prev.current=p
 const a=m.current
 if(!a||!on||!last)return
 if(p.live){
 if(last.round!==p.round||!last.live){a.stop();a.play('launch',.32,1.3)
 if(p.left>=8){a.play(['readyB','start','ready','startB'][p.round%4],1)
 a.play('anthem',.26,2);a.play('chant',.38,1,1,.95)}}
 if(p.left>10&&p.left!==last.left)a.play('bell',.25,.46,1+(13-p.left)*.22)
 if(p.left===10&&last.left>10){
  a.play('hit',.31,.7);a.play('crowd',.32,1.4,1.15)
 }
 if(!last.chosen&&p.chosen){a.play('pick',.24,.74,1.3);a.play('bell',.12,.38,1.65,.14)}
 if(p.left<=5&&last.left>5&&p.left>0){
 a.play('roll',.28,p.left,1,0,6-p.left)
 if(p.left>=4)a.play('five',1,1.3,1.06)
 }
 if(p.left>0&&p.left<=3&&p.left!==last.left){a.play('bell',.17,.42,1.1+(3-p.left)*.2);a.play(['','one','two','three'][p.left],1,.91,1.05)}
 }else if(p.result>=0&&(last.live||p.round!==last.round)){
 a.stop()
 if(p.result<2){void a.champion(p.winner,p.round)
 a.play('roar',.42,3);a.play('crowd',.47,3,1,1.6)
 a.play(p.round%2?'brass':'win',.38,4.6,1,p.round%2?.35:1.55)}
 else {a.play('hit',.18,.75);a.play(p.result===2?(p.round%2?'draw':'drawB'):'timeout',1,10,1,.15)}
 }else if(p.result<0&&!p.live&&last.result>=0)a.stop()
 },[p.round,p.live,p.result,p.left,p.chosen,on])
 return <button className="fx" aria-label={on?'كتم مؤثرات اللعبة':'تشغيل مؤثرات اللعبة'} aria-pressed={on} onClick={()=>{
 if(on){localStorage.fx='off';m.current?.stop();toggle(false)}
 else{localStorage.fx='on';unlock();if(p.live)void m.current?.play('bell',.32,.5);else if(p.result>=0&&p.result<2)void m.current?.champion(p.winner,p.round);else void m.current?.play('nice',.86)}
 }}>{on?'🔊':'🔈'}</button>
}
export function Sparks({win}:{win:boolean}){
 return <div className="sparks" aria-hidden>{Array.from({length:win?64:20},(_,i)=><i key={i} style={{left:(i*47%100)+'%',animationDelay:(i%13)*.09+'s',animationDuration:1.5+i%8*.24+'s',background:['#ffe459','#6efefb','#ff8246','#ed9cff'][i%4]}}/>)}</div>
}
