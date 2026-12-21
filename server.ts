import {WebSocketServer,WebSocket} from 'ws'
import {existsSync,unlinkSync,chmodSync} from 'node:fs'
import {createServer} from 'node:http'
import {POST as game} from './app/api/game/route'
import {POST as worms} from './app/api/worms/route'
const server=createServer(async(req,res)=>{
 const origin=req.headers.origin
 if(origin&&origin!=='https://mujibalqahtani.github.io'&&origin!==process.env.DEV_ORIGIN){res.writeHead(403).end();return}
 if(origin)res.setHeader('Access-Control-Allow-Origin',origin)
 res.setHeader('Access-Control-Allow-Methods','POST, GET, OPTIONS')
 res.setHeader('Access-Control-Allow-Headers','Content-Type')
 res.setHeader('Access-Control-Max-Age','7200')
 res.setHeader('Cache-Control','no-store')
 if(req.method==='OPTIONS'){res.writeHead(204).end();return}
 if(req.url==='/'||req.url==='/health'){res.end('OK');return}
 const handler=req.url==='/api/game'?game:req.url==='/api/worms'?worms:null
 if(!handler||req.method!=='POST'){res.writeHead(404).end();return}
 try{
 const chunks=[];let length=0
 for await(const chunk of req){
 length+=chunk.length
 if(length>24000){res.writeHead(413).end();return}
 chunks.push(chunk)
 }
 const response=await handler(new Request('http://localhost'+req.url,{method:'POST',headers:{'content-type':req.headers['content-type']||'','content-length':String(length)},body:Buffer.concat(chunks)}))
 res.writeHead(response.status,{'Content-Type':'application/json'}).end(await response.text())
 }catch(e){console.error(e instanceof Error?e.message:'request error');res.writeHead(500).end('{}')}
})

const sockets=new WebSocketServer({noServer:true,maxPayload:24576,perMessageDeflate:false})
server.on('upgrade',(req,socket,head)=>{
 const origin=req.headers.origin
 if(req.url!=='/ws'||!origin||(origin!=='https://mujibalqahtani.github.io'&&origin!==process.env.DEV_ORIGIN)||sockets.clients.size>=120){
  socket.destroy();return
 }
 sockets.handleUpgrade(req,socket,head,ws=>sockets.emit('connection',ws))
})
const lobby=new Set<WebSocket>()
const alive=new WeakSet<WebSocket>()
sockets.on('connection',ws=>{
 let count=0,start=Date.now(),foodCache=""
 alive.add(ws)
 ws.on('pong',()=>alive.add(ws))
 ws.on('error',()=>ws.terminate())
 ws.on('close',()=>lobby.delete(ws))
 ws.on('message',async(raw,binary)=>{
  if(Date.now()-start>=1000){start=Date.now();count=0}
  if(binary||++count>45||ws.bufferedAmount>131072){ws.close(1008);return}
  try{
   const {id,path,body}=JSON.parse(raw.toString())
   if(!Number.isSafeInteger(id)||!['game','worms'].includes(path)||!body){ws.close(1008);return}
   if(path==='game')lobby.add(ws)
   const payload=JSON.stringify(body)
   const req=new Request('http://localhost/api/'+path,{method:'POST',headers:{'content-type':'application/json','content-length':String(Buffer.byteLength(payload))},body:payload})
   const result=await (path==='game'?game:worms)(req)
   const data=await result.json()
   // WebSocket guarantees ordering. Keep the food cache local to this connection.
   if(path==='worms'&&body.reuseFood&&Array.isArray(data.food)){
    const packed=JSON.stringify(data.food)
    if(body.op==='move'&&foodCache===packed)data.food=null
    else foodCache=packed
   }
   if(ws.readyState===1)ws.send(JSON.stringify({id,status:result.status,data}))
   if(path==='game'&&data.seats&&!data.error&&body.op!=='sync'){
    for(const peer of lobby)if(peer!==ws&&peer.readyState===1&&!peer.bufferedAmount)peer.send('{"refresh":true}')
   }
  }catch{ws.close(1007)}
 })
})
setInterval(()=>{
 for(const ws of sockets.clients){
  if(!alive.delete(ws)){ws.terminate();continue}
  ws.ping()
 }
},25000).unref()
const sock=process.env.LAMMAH_SOCKET
if(sock){
 if(existsSync(sock))unlinkSync(sock)
 server.listen(sock,()=>chmodSync(sock,0o660))
}else server.listen(Number(process.env.PORT||3210),'0.0.0.0')
