import {createRoot} from 'react-dom/client'
import './app/globals.css'
import Home from './app/page'
import Worms from './app/worms/page'
import Gate from './app/Gate'
const dragon=location.pathname.includes('/worms')
const duel=location.pathname.includes('/duel')||/^#leader=[0-9a-f]{64}$/.test(location.hash)
const root=document.getElementById('root')!
const status=document.getElementById('status')!
if(dragon||duel){
const delay=setTimeout(()=>status.hidden=false,1800)
fetch(API+'/health').then(()=>{clearTimeout(delay);status.hidden=true}).catch(()=>{status.innerText='تعذّر الاتصال بالسيرفر، حدّث الصفحة'})
document.title=(dragon?'ساحة التنين':'حجرة ورقة مقص')+' | عرش التحدّي'
}
createRoot(root).render(dragon?<Worms/>:duel?<Home/>:<Gate/>)
