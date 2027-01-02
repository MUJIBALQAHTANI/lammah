import './stories/check-voice.mjs'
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

mkdirSync(dir+'/genius',{recursive:true})
await build({entryPoints:['genius/client.tsx'],bundle:true,jsx:'automatic',minify:true,external:['/lammah/*'],outfile:dir+'/race.js',define:{API:JSON.stringify(process.env.API_URL||'http://127.0.0.1:3210')}})
const version=createHash('sha256').update(readFileSync(dir+'/race.js')).update(readFileSync(dir+'/race.css')).digest('hex').slice(0,16)
mkdirSync(dir+'/stories',{recursive:true})
await build({entryPoints:['stories/client.tsx'],bundle:true,jsx:'automatic',minify:true,external:['/lammah/*'],outfile:dir+'/stories.js',define:{API:JSON.stringify(process.env.API_URL||'http://127.0.0.1:3210')}})
const storyVersion=createHash('sha256').update(readFileSync(dir+'/stories.js')).update(readFileSync(dir+'/stories.css')).digest('hex').slice(0,16)
const site='https://mujibalqahtani.github.io/lammah/'
for(const [path,title,desc] of [
 ['','عرش التحدّي | ألعاب معجب','اختر لعبتك وتحدَّ أصحابك في خمس مغامرات عائلية.'],
 ['duel','حجرة ورقة مقص','اختر حركتك سرًّا قبل نهاية العد التنازلي وتحدَّ صديقك.'],
 ['worms','ساحة التنين','اجمع الجواهر وطارد التنانين واصعد للقمة.'],
 ['boom','قنبلة الغدر','مطاردة حماسية بين شوارع المزاحمية ونفود جو. من يبقى للنهاية؟'],
 ['stories','وحّدوا أقوالكم | تحت التحقيق','من لاعبين إلى ١٢. افتحوا ملف الليلة واكشفوا الحقيقة مع أبو ناصر.'],
 ['genius','سباق العباقرة','تعلّم الإنجليزية وتحدَّ أصحابك. اسمع، فكّر، اختر!']
]){
const url=site+(path?path+'/':''),image=site+'share-'+(path||'home')+'-v1.jpg'
const [entry,v]=path==='stories'?['stories',storyVersion]:path==='genius'?['race',version]:['game',revision]
const html=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${title}${path?' | عرش التحدّي':''}</title>
<meta name="description" content="${desc}"><meta name="theme-color" content="#120b31"><link rel="canonical" href="${url}">
<link rel="icon" href="/lammah/favicon.ico"><link rel="icon" type="image/svg+xml" href="/lammah/favicon.svg">
<link rel="icon" sizes="16x16" href="/lammah/favicon-16x16.png"><link rel="icon" sizes="32x32" href="/lammah/favicon-32x32.png">
<link rel="apple-touch-icon" sizes="180x180" href="/lammah/apple-touch-icon.png"><meta name="apple-mobile-web-app-title" content="عرش التحدّي"><link rel="manifest" href="/lammah/site.webmanifest">
<meta property="og:type" content="website"><meta property="og:locale" content="ar_SA"><meta property="og:site_name" content="عرش التحدّي"><meta property="og:url" content="${url}"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:alt" content="${title} · ${desc}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${desc}"><meta name="twitter:image" content="${image}"><meta name="twitter:image:alt" content="${title}">
<link rel="stylesheet" href="/lammah/${entry}.css?v=${v}"></head><body><div id="root"></div><div hidden id="status" style="position:fixed;top:12%;z-index:100;background:#201840;color:white;padding:12px;border-radius:12px;left:50%;transform:translateX(-50%);text-align:center">جارٍ الاتصال بساحة التحدّي…</div><script src="/lammah/${entry}.js?v=${v}"></script></body></html>`
writeFileSync(dir+'/'+(path?path+'/':'')+'index.html',html)
}
