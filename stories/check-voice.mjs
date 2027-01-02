import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
for(const key of ['VOICE_GENERATION_ENABLED','PAID_TTS_ENABLED','ALLOW_EXTERNAL_AUDIO_GENERATION']){
 if(process.env[key]&&!['0','false'].includes(process.env[key]))throw Error('Only archived clips permitted')
 process.env[key]='false'
}
const bank=read('stories/bassam.sha256','utf8').trim().split('\n')
if(bank.length!==318)throw Error('voice manifest')
for(const row of bank){
 const [hash,path]=row.split(/ +/)
 if(createHash('sha256').update(read(path)).digest('hex')!==hash)throw Error(path)
}
