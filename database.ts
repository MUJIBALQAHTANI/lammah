import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
function database(){
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('schema.sql','utf8'))
// Bind values per invocation. Only immutable SQL strings share a prepared statement.
const statements=new Map<string,ReturnType<typeof db.prepare>>()
function prepare(sql:string){
 const stmt=statements.get(sql)??db.prepare(sql)
 if(!statements.has(sql)&&statements.size<64)statements.set(sql,stmt)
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
return {prepare,batch}
}
export const env={DB:database(),bombDB:database(),trainingDB:database()}
