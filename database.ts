import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('schema.sql','utf8'))
function prepare(sql:string){
 const stmt=db.prepare(sql)
 let args:any[]=[]
 return {
 bind(...values:any[]){args=values;return this},
 first(key:string){return stmt.get(...args)?.[key]},
 run(){
 if(/^SELECT/i.test(sql))return {results:stmt.all(...args),meta:{changes:0}}
 return {results:[],meta:stmt.run(...args)}
 }
 }
}
function batch(queries:ReturnType<typeof prepare>[]){
 db.exec('BEGIN')
 try{const results=queries.map(q=>q.run());db.exec('COMMIT');return results}
 catch(e){db.exec('ROLLBACK');throw e}
}
export const env={DB:{prepare,batch}}
export function waitUntil(_result:unknown){}
