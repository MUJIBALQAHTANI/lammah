export const portraits=['الوردية','المرحة','البنفسجية','الذكية','الفارس','المغامر','الرياضي','المخترع','الرحّال','الأصيل','رائد الفضاء','القائد','الثعلب','النمر الثلجي','الباندا','الأسد']
export function Portrait({n}:{n:number}){
 return <span className="portrait" role="img" aria-label={portraits[n]} style={{backgroundPosition:(n%4)*100/3+'% '+Math.floor(n/4)*100/3+'%'}}/>
}
