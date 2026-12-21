import {createServer} from 'node:http'
import {POST as game} from './app/api/game/route'
import {POST as worms} from './app/api/worms/route'
createServer(async(req,res)=>{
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
}).listen(Number(process.env.PORT||3210),'0.0.0.0')
