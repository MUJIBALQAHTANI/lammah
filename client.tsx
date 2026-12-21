import {createRoot} from 'react-dom/client'
import './app/globals.css'
import Home from './app/page'
import Worms from './app/worms/page'
const root=document.getElementById('root')!
const status=document.getElementById('status')!
const delay=setTimeout(()=>status.hidden=false,1800)
fetch(API+'/health').then(()=>{clearTimeout(delay);status.hidden=true}).catch(()=>{status.innerText='تعذّر الاتصال بالسيرفر، حدّث الصفحة'})
createRoot(root).render(location.pathname.includes('/worms')?<Worms/>:<Home/>)
