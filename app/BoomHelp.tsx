import {useRef} from 'react'
export default function BoomHelp({home=false}:{home?:boolean}){
 const box=useRef<HTMLDialogElement>(null)
 return <>
 <button type="button" className="bGuide" onClick={()=>box.current?.showModal()}>{home?'💣 كيف ألعب قنبلة الغدر؟':'كيف ألعب؟'}</button>
 <dialog ref={box} className="bGuideBox" aria-label="شرح قنبلة الغدر" dir="rtl">
 <button className="guideClose" aria-label="إغلاق" onClick={()=>box.current?.close()}>×</button>
 <h2>قنبلة الغدر</h2>
 <strong>٣ إلى ٢٠ لاعبًا أو العب مع البوتات · آخر واحد يبقى يفوز</strong>
 <ol>
 <li><b>جهّز بطلك</b>اختر صورتك وقدرتك واضغط «ادخل المعركة». يبدأ العدّ بعد تسجيل ثالث لاعب. فعّل «إضافة ٣ بوتات» قبل الدخول للعب حتى لو كنت وحدك. اختاروا نفس الخيار عشان تجتمعون في نفس الصالة.</li>
 <li><b>تحرّك واهرب</b>صورتك محاطة بلون فيروزي. حرّك الماوس فوق الساحة، أو اسحب بإصبعك داخلها أو على عصا التحكم أسفل اليسار.</li>
 <li><b>القنبلة معك؟</b>الحق أي منافس والمس صورته لتمريرها. الفتيل ما يبدأ من جديد، وإذا انفجرت وأنت حاملها تخرج وتكمل كمشاهد.</li>
 <li><b>استخدم قدرتك أسفل اليمين</b>اندفع أو جمّد القريبين. الدرع والاختفاء متاحان وقت الهروب فقط. تتجدد القدرة بعد ٨٫٥ ثوانٍ.</li>
 <li><b>العب مرة ثانية</b>بعد خروجك أو عند التتويج، اضغط «إعادة الجولة» لحجز طلب دخولك للجولة التالية. تبدأ عند اكتمال ثلاثة لاعبين.</li>
 </ol>
 {home?<a href="/lammah/boom/">اختر بطلك</a>:<button onClick={()=>box.current?.close()}>فهمت، يلا!</button>}
 </dialog></>
}
