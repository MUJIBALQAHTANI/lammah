import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import {readFileSync,cpSync,mkdirSync,writeFileSync} from 'node:fs'
await build({entryPoints:['server.ts'],bundle:true,platform:'node',format:'cjs',outfile:'dist/server.cjs'})
const dir='dist/lammah'
mkdirSync(dir+'/boom',{recursive:true})
mkdirSync(dir+'/worms',{recursive:true})
mkdirSync(dir+'/duel',{recursive:true})
cpSync('public',dir,{recursive:true})
cpSync('node_modules/@fontsource/lalezar/files/lalezar-arabic-400-normal.woff2',dir+'/title.woff2')
cpSync('node_modules/@fontsource/lalezar/LICENSE',dir+'/title-license.txt')
const town=await build({entryPoints:['app/Town.ts'],bundle:true,minify:true,format:'esm',write:false})
const townName='town-'+createHash('sha256').update(town.outputFiles[0].contents).digest('hex').slice(0,12)+'.js'
writeFileSync(dir+'/'+townName,town.outputFiles[0].contents)
await build({entryPoints:['client.tsx'],bundle:true,jsx:'automatic',minify:true,external:['/lammah/*'],outfile:dir+'/game.js',inject:['./beacon.ts','./transport.ts'],define:{TOWN_URL:JSON.stringify('/lammah/'+townName),API:JSON.stringify(process.env.API_URL||'http://127.0.0.1:3210')}})
const revision=createHash('sha256').update(readFileSync(dir+'/game.js')).update(readFileSync(dir+'/game.css')).digest('hex').slice(0,16)
const html=`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>عرش التحدّي | ألعاب معجب</title><link rel="stylesheet" href="/lammah/game.css?v=${revision}"><body><div id="root"></div><div hidden id="status" style="position:fixed;top:12%;z-index:100;background:#201840;color:white;padding:12px;border-radius:12px;left:50%;transform:translateX(-50%);text-align:center">جارٍ الاتصال بساحة التحدّي…</div><script src="/lammah/game.js?v=${revision}"></script></body></html>`
for(const path of ['/index.html','/worms/index.html','/boom/index.html','/duel/index.html'])writeFileSync(dir+path,html)
