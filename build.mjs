import {build} from 'esbuild'
import {cpSync,mkdirSync,writeFileSync} from 'node:fs'
await build({entryPoints:['server.ts'],bundle:true,platform:'node',format:'esm',outfile:'dist/server.mjs'})
const dir='dist/lammah'
mkdirSync(dir+'/worms',{recursive:true})
cpSync('public',dir,{recursive:true})
await build({entryPoints:['client.tsx'],bundle:true,jsx:'automatic',minify:true,external:['/lammah/*'],outfile:dir+'/game.js',inject:['./beacon.ts'],define:{API:JSON.stringify(process.env.API_URL||'http://127.0.0.1:3210')}})
const html=`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>لمّة معجب | ألعاب الأصدقاء</title><link rel="stylesheet" href="/lammah/game.css"><body><div id="root"></div><div hidden id="status" style="position:fixed;top:12%;z-index:100;background:#201840;color:white;padding:12px;border-radius:12px;left:50%;transform:translateX(-50%);text-align:center">جاري تشغيل السيرفر.. أول دخول قد يستغرق دقيقة</div><script src="/lammah/game.js"></script></body></html>`
for(const path of ['/index.html','/worms/index.html'])writeFileSync(dir+path,html)
