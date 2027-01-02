import {useEffect,useRef,useState} from 'react'
import {Portrait} from '../app/Portrait'
import {soundPrefs,fx,music,line} from './sound'
import {tier,special} from './titles'

export function Director({phase,reaction,step}:any){
 const mood=phase==='jury'?'verdict':phase==='end'?'celebrate':phase==='defend'?'press':phase==='ask'?'listen':reaction===4?'shock':reaction===3?'smile':'think'
 return <svg key={step} className={'nasser '+mood} viewBox="0 0 160 160" role="img" aria-label="أبو ناصر">
 <defs><radialGradient id="lit" cy=".3"><stop stopColor="#3a7477"/><stop offset="1" stopColor="#081621"/></radialGradient><linearGradient id="skin" x2="0" y2="1"><stop stopColor="#ffcf97"/><stop offset="1" stopColor="#cb764c"/></linearGradient><pattern id="stitch" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#f8d5b4"/><path stroke="#c03938" strokeWidth="3" d="M0 0L10 10M10 0L0 10"/></pattern></defs>
 <circle cx="80" cy="80" r="78" fill="url(#lit)" stroke="#d4a55e" strokeWidth="3"/>
 <g className="breath"><path fill="#1a3347" stroke="#091b27" strokeWidth="3" d="M18 126Q80 70 142 126Q80 185 18 126"/><path fill="#ffedcd" d="M56 106L80 148L104 106Z"/>
 <g className="head3"><path fill="url(#stitch)" stroke="#752c2a" strokeWidth="2" d="M20 110L29 41Q79-15 132 41L142 111L109 127L80 55L51 127Z"/>
 <path fill="url(#skin)" stroke="#6c3429" strokeWidth="3" d="M42 54Q79 21 118 54L116 88Q110 118 80 120Q50 118 44 88Z"/>
 <path d="M31 44Q80 -4 129 44M31 51Q80 4 129 51" fill="none" stroke="#111721" strokeWidth="8" strokeLinecap="round"/>
 <g className="blink3">{[63,97].map(x=><g key={x}><ellipse fill="#ffefda" cx={x} cy="73" rx="11" ry="8"/><g className="gaze"><circle cx={x} cy="73" r="6" fill="#211623"/><circle cx={x+2} cy="71" r="2" fill="white"/></g></g>)}</g>
 <path className="brow3" d="M50 60Q57 55 72 61" stroke="#281922" strokeWidth="6" fill="none" strokeLinecap="round"/><path d="M89 61Q103 55 111 60" fill="none" stroke="#281922" strokeWidth="6" strokeLinecap="round"/>
 <path d="M77 76L74 86Q80 90 86 86" fill="#bd613c" />
 <ellipse className="lip" cx="80" cy="102" rx="10" ry="6" fill="#451421"/><path fill="#301d22" d="M80 91C60 81 64 104 49 96Q61 109 80 97Q100 109 111 96C96 104 99 81 80 91"/><path d="M73 111Q80 115 87 111" fill="none" stroke="#643428" strokeWidth="3"/></g></g>
 <g className="folder3"><path d="M20 121H56L62 129H92V155H20Z" fill="#aa6431"/><path d="M23 126H87V151H23Z" fill="#fff1cc"/><path className="flap3" d="M14 131H90L94 156H20Z" fill="#e7b767" stroke="#7b461f"/><circle cx="58" cy="143" r="7" fill="#97372b"/></g>
 <g className="arm3"><path d="M132 134L111 132" stroke="#112534" strokeWidth="19" strokeLinecap="round"/><path d="M111 123Q100 121 96 130L79 131Q75 136 81 138L94 138Q96 148 113 141Z" fill="url(#skin)" stroke="#783624" strokeWidth="2"/></g></svg>
}
const labels=['بدون أحكام','خفيفة','مضحكة','تمثيل','ذكاء وسرعة','عائلية','مزيج','اقتراح خاص']
export function Consent({s,self,host,send}:any){
 const c=s.court
 const [suggest,set]=useState(''),[cat,C]=useState(c?.category||6)
 if(!c||self.watch)return null
 if(c.disabled)return <small>هذا المجلس بدون أحكام</small>
 const setCfg=(obj:any)=>send('courtConfig',{category:c.category,shared:c.shared,choose:c.choose,...obj})
 return <section className="courtConsent"><h3>محكمة الطقطقة <small>· {labels[c.category]}</small></h3>
 {host&&s.serial===0&&!c.mine&&!c.frozen&&<details><summary>ترشيح الفئة وطريقة الاختيار</summary>
 <select aria-label="فئة الأحكام" value={cat} onChange={e=>{const v=+e.target.value;C(v);if(v!==7)setCfg({category:v})}}>{labels.map((l,i)=><option key={l} value={i}>{l}</option>)}</select>
 {cat===7&&<><input value={suggest} maxLength={90} placeholder="اقتراح عائلي آمن" onChange={e=>set(e.target.value)}/><button onClick={()=>setCfg({category:7,custom:suggest})}>عرض الاقتراح</button></>}
 <button onClick={()=>setCfg({choose:!c.choose,custom:c.custom})}>{c.choose?'الفائز يختار من ثلاثة':'عجلة الأحكام'}</button>
 <button onClick={()=>setCfg({shared:!c.shared,custom:c.custom})}>{c.shared?'الثنائي ينفّذ معًا':'تحدٍّ لكل فرد'}</button></details>}
 {c.custom&&<p className="paper">{c.custom}</p>}
 {c.mine?<><small>تم حفظ موافقتك سرًا. لا تُفعّل الأحكام إلا بالإجماع.</small><button onClick={()=>send('withdraw')}>سحب موافقتي</button></>:<>
 <p>توافق على الأحكام المضحكة لهالجلسة؟</p>
 <small>تحدٍّ اختياري بعد النتيجة · {c.choose?'ترشيح الفائز':'عجلة'} · بلا خصم نقاط. عدم التصويت يعني الإلغاء.</small>
 <div className="split"><button onClick={()=>send('consent',true,{category:c.category,wording:c.custom})}>نعم، موافق{self.female?'ة':''}</button><button onClick={()=>send('consent',false)}>لا، بدون أحكام</button></div></>}
 </section>
}
export const genderRole=(role:string,f:boolean)=>!f?role:({'محقق':'محققة','مسؤول':'مسؤولة','بريء':'بريئة'} as any)[role]||role
export function Profile({data,female}:any){
 if(!data)return <p>ينفتح سجلّك بعد أول جولة من هذا المتصفح.</p>
 const t=tier(data.xp,female)
 return <section className="record"><h3>{t.title} · المستوى {t.level} / 50</h3>
 <progress max="100" value={t.level===50?100:data.xp%100}/><p>{data.xp} خبرة · {data.count} جولة · {data.wins} فوز {data.count>=5?' · '+Math.round(100*data.wins/data.count)+'٪':''}</p>
 <p>المتوسط {data.grades?(data.sum/10/data.grades).toFixed(1):'—'}　 أفضل تقييم {data.best??'—'}</p><p>انتصارات ضد أبو ناصر {data.beat} · أفضل ثنائي {data.bestPair} فوز</p>
 <h3>وسام التحقيق</h3>
 <div className="split">{special.map((row,i)=><small className={data.counts[i]?'bright':'dim'} key={i}><b>{row[female?1:0]} · {data.counts[i]}</b><br/>{row[2]}</small>)}</div></section>
}
export function Wheel({s,send,person}:any){
 const t=s.court?.trial
 const [,paint]=useState(0),offset=useRef(performance.now()-s.now)
 useEffect(()=>{if(!t)return;const id=setInterval(()=>paint(n=>n+1),150);return()=>clearInterval(id)},[!!t])
 useEffect(()=>{
  if(!t)return
  if(t.state==='spin'){music(7);fx(1)}
  if(t.state==='ready'){fx(3);music(8)}
  if(t.state==='done'){fx(11);music(10)}
  if(t.state==='skipped')music(10)
 },[t?.state,t?.order?.id])
 if(!t)return null
 const me=t.ids.includes(s.id),who=t.ids.map((id:string)=>person(id).name).join(' و ')
 const act=(op:string,x:any={})=>send(op,{rev:t.rev,...x})
 const now=performance.now()-offset.current
 const remain=Math.max(0,Math.ceil((t.until-now)/1000))
 const late=Math.min(3500,Math.max(0,now-t.until+3500))
 const done=t.state==='done',skip=t.state==='skipped'
 const sector=(t.order?.group||0)
 return <section className="court3">
 <small>أحكام أبو ناصر · بدون خصم نقاط</small><h2>محكمة الطقطقة</h2><b>{who}</b>
 {t.state==='choose'?<>{t.by===s.id?t.options.map((x:any,i:number)=><button className="full" key={i} onClick={()=>act('selectOrder',{index:i})}>{x.title}</button>):<p>الفائز يختار من ثلاثة · {remain}</p>}</>:skip?<h3>تخطّينا الحكم</h3>:<>
 {t.state==='spin'?<div className="wheelWrap"><div key={t.rev} className="wheel3" style={{transform:'rotate('+(1800-22.5-45*sector)+'deg)',animationDelay:(Math.max(0,t.until-now-3500)-late)+'ms'}}>{['أداء','كلام','صامت','ذكاء','مجلس','ثنائي','حركة','أسطوري'].map((n,i)=><span key={n} style={{transform:'rotate('+(i*45+22.5)+'deg)'}}>{n}</span>)}</div></div>:
 <div className="paper decree"><strong>{t.order.category} · {t.order.duration} ثانية</strong><h3>{t.order.title}</h3><small style={{color:'#4e3321'}}>{t.order.alternative}</small></div>}
 {done?<h3 className="doneStamp">تم تنفيذ الحكم · قدّها</h3>:<>
 {me&&t.state==='ready'&&<button className="primary full" onClick={()=>act('perform')}>ابدأ تنفيذ الحكم</button>}
 {t.state==='running'&&<h2>{remain} ث</h2>}
 {me&&['running','confirm'].includes(t.state)&&<button disabled={t.done} onClick={()=>act('complete')}>{t.done?'بانتظار الشريك':'تم التنفيذ'}</button>}
 {!me&&!person(s.id).watch&&!t.voted&&['running','confirm'].includes(t.state)&&<div className="split"><button onClick={()=>act('cheer',{yes:true})}>قدّها</button><button onClick={()=>act('cheer',{yes:false})}>محاولة حلوة</button></div>}
 {t.cheers>0&&<p>تصفيق المجلس · {t.cheers}</p>}
 {me&&!t.replaced&&<button onClick={()=>act('swap')}>استبدل الحكم</button>}</>}
 </>}
 {me&&!done&&!skip&&<button onClick={()=>act('skip')}>تخطّي الحكم</button>}</section>
}
export function Podium({s,person,send}:any){
 const list=s.final.results
 return <><div className="podium3">
 {list.map((r:any,i:number)=>{
 const a=r.rating,p=person(r.id)
 return <section key={r.id} className="grade3" style={{animationDelay:(Math.min(i,4)*80)+'ms'}}>
 <div className="row"><Portrait n={p.pic}/><b>{list.findIndex((v:any)=>v.points===r.points)+1} · {p.name}<br/><small>{genderRole(r.role,p.female)}　{r.points} نقطة</small></b><strong>{a?.value==null?'غير مقيم':<bdi>{a.value.toFixed(1)} / 10</bdi>}</strong></div>
 {a&&<><progress value={a.value??0} max="10"/><small>السابق {a.previous??'—'}　التغيّر <bdi>{a.change>0?'+':''}{a.change??'—'}</bdi>　المتوسط {a.avg??'—'}　الأفضل {a.best??'—'}</small>
 {a.won&&<div className="medal3"><svg width="32" height="40" viewBox="0 0 40 50" aria-hidden="true"><path fill="#198b83" stroke="#b7f6d5" d="M9 24L5 49L20 41L35 49L31 24Z"/><circle cx="20" cy="18" r="16" fill="#ad6124" stroke="#ffdf87" strokeWidth="3"/><path fill="#ffedaf" d="m20 6 3.6 7 8 1-5.8 6 1.2 8-7-4-7 4 1.2-8-5.8-6 8-1Z"/></svg>وسام التحقيق · {s.team?'نجاح الثنائي':list[1]?.points===r.points?'صدارة مشتركة':'صدارة الجولة'}</div>}
 <p>{a.why} · {p.female?a.comment.replace('تستاهل','تستاهلين'):a.comment}</p>{a.fresh.map((x:string)=><strong className="honor3" key={x}>{x==='نكبة خويه'||x==='نكبة خويتها'?'نكبة '+(person(s.pair.find((id:string)=>id!==p.id))?.female?(p.female?'خويّتها':'خويّته'):(p.female?'خويها':'خويه')):x}</strong>)}</>}
 </section>})}</div>
 <details className="explain3"><summary>كيف كشفكم أبو ناصر؟</summary>
 {s.reasoning?.map((h:any,i:number)=><div key={i}><b>{i+1} · {h.text}</b><p>{h.why} · {s.history[i].answers.map((x:string,k:number)=>x==='أنا'?person(s.pair[k]).name:x==='شريكي'?person(s.pair[1-k])?.name:x||'انتهى الوقت').join(' / ')}</p>
 {h.links.map((f:any,k:number)=><p key={k}>{s.history.find((v:any)=>v.q.id===f.ref)?.q.text} ← {f.text}</p>)}{h.proof&&<small>{h.proof}</small>}</div>)}</details>
 <Wheel {...{s,person,send}}/></>
}
