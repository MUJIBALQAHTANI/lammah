let current:WebSocket|undefined
let counter=0,retryAt=0
const pending=new Map<number,{socket:WebSocket,finish:(v?:Response)=>void}>()
export function request(url:string,options:RequestInit){
 if(!window.WebSocket||Date.now()<retryAt)return fetch(url,options)
 if(!current||current.readyState>=2){
  const socket=current=new WebSocket(API.replace(/^http/,'ws')+'/ws')
  let food:number[]|undefined
  socket.onmessage=({data})=>{
   const msg=JSON.parse(data)
   if(msg.refresh){window.dispatchEvent(new Event('roundChange'));return}
   if(msg.data?.worms){
    if(msg.data.fast)msg.data.worms=msg.data.worms.map(([id,name,pic,color,angle,aim,score,shield,dead,bot,boost,energy,kills,length,tail,path,bodyLimit]:any[])=>({id,name,pic,color,angle,aim,score,shield,dead,bot:!!bot,boost:!!boost,energy,kills,length,tail,path,bodyLimit}))
    if(msg.data.patch&&food){
     const [removed,added]=msg.data.patch
     const drop=new Set(removed)
     food=food.filter((_,i)=>!drop.has(i)).concat(added)
    }
    if(msg.data.food===null)msg.data.food=food
    else food=msg.data.food
   }
   const task=pending.get(msg.id)
   if(task?.socket===socket)task.finish(new Response(JSON.stringify(msg.data),{status:msg.status}))
  }
  socket.onclose=()=>{
   if(current===socket){current=undefined;retryAt=Date.now()+2500}
   for(const task of pending.values())if(task.socket===socket)task.finish()
  }
 }
 const socket=current,id=++counter
 return new Promise<Response>((resolve,reject)=>{
  let sent=false
  const abort=()=>{socket.close();finish()}
  const send=()=>{
   if(!pending.has(id))return
   if(socket.readyState!==1){finish();return}
   socket.send(JSON.stringify({id,path:url.split('/').pop(),body:JSON.parse(String(options.body))}))
   sent=true
  }
  function finish(response?:Response){
   if(!pending.delete(id))return
   options.signal?.removeEventListener('abort',abort)
   socket.removeEventListener('open',send)
   if(response)resolve(response)
   else if(!sent&&!options.signal?.aborted)resolve(fetch(url,options))
   else reject(new Error('Disconnected'))
  }
  pending.set(id,{socket,finish})
  options.signal?.addEventListener('abort',abort,{once:true})
  if(socket.readyState===1)send()
  else socket.addEventListener('open',send,{once:true})
 })
}
window.addEventListener('pagehide',()=>current?.close())
