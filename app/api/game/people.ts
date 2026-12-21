export async function presence(db:D1Database,b:any,id:string,role:string,player:string){
 const time=Date.now(),cut=time-18000
 const voice=typeof b.voice==='string'&&/^[a-f0-9-]{36}$/.test(b.voice)?id+'.'+b.voice:''
 const name=role==='leader'?'الليدر':player||(typeof b.nick==='string'&&/^[\p{L}\p{M}\p{N} ]{1,16}$/u.test(b.nick.trim())?b.nick.trim():'زائر '+id.slice(0,4))
 const run=(q:string,...args:any[])=>db.prepare(q).bind(...args)
 if(b.op==='leave'){
 await run('DELETE FROM people WHERE id=?',id).run()
 return {}
 }
 if(b.op==='signal'){
 if(!voice||typeof b.to!=='string'||b.to.length>110||typeof b.payload?.sdp!=='string'||b.payload.sdp.length>16000||!['offer','answer'].includes(b.payload.type))return {}
 await run('INSERT INTO signals(src,dest,payload,sent) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM people WHERE voice=? AND seen>?) AND EXISTS(SELECT 1 FROM people WHERE voice=? AND seen>?) AND (SELECT count(*) FROM signals WHERE src=? AND sent>?)<80',voice,b.to,JSON.stringify({type:b.payload.type,sdp:b.payload.sdp}),time,voice,cut,b.to,cut,voice,time-10000).run()
 return {}
 }
 const batch=[run('INSERT INTO people VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,role=excluded.role,voice=excluded.voice,mic=excluded.mic,seen=excluded.seen WHERE people.seen<? OR people.name!=excluded.name OR people.role!=excluded.role OR people.voice!=excluded.voice OR people.mic!=excluded.mic',id,name,role,voice,voice&&b.mic?1:0,time,time-5500),
 run('SELECT id,name,role,voice,mic FROM people WHERE seen>? ORDER BY role,id',cut)]
 if(voice)batch.push(run('SELECT id,src,payload FROM signals WHERE dest=? AND id>? AND sent>? ORDER BY id LIMIT 80',voice,Number(b.after)||0,time-30000))
 if(Math.random()<.12){batch.push(run('DELETE FROM people WHERE seen<?',cut),run('DELETE FROM signals WHERE sent<?',time-30000))}
 const results=await db.batch(batch)
 return {id,voice,people:results[1].results,messages:voice?results[2].results:[]}
}
