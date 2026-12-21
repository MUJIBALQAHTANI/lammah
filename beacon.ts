export function leaveBeacon(url:string,body:Blob){
 void fetch(url,{method:'POST',body,keepalive:true}).catch(()=>{})
}
