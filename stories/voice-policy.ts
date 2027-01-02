// Never enable synthesis in the investigation application or its tooling.
export const voicePolicy=Object.freeze({VOICE_GENERATION_ENABLED:false,PAID_TTS_ENABLED:false,ALLOW_EXTERNAL_AUDIO_GENERATION:false,voiceId:'Nalrct5FLAzvLbMfypL0',providerRequests:0})
export function localAudio(key:string){
 const m=/^([bfm])(0|[1-9][0-9]{0,2})$/.exec(key)
 if(!m||Number(m[2])>=({b:318,f:13,m:11} as any)[m[1]])throw Error('Local recording required')
 return '/lammah/stories/'+key+'.mp3'
}
