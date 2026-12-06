// Narration: plays the recorded MP3 when the stop has one, otherwise the phone's best Spanish voice.
type Voice={name:string;lang:string};
type Events={start():void;end():void;error(message:string):void};

const natural=/natural|neural|premium|enhanced|mejorad|online|google|siri/i;
const region=(lang:string)=>{const l=lang.toLowerCase().replace('_','-');return /^es-(uy|ar)/.test(l)?3:/^es-(419|us|mx|co|cl|py|pe)/.test(l)?2:l.startsWith('es')?1:0;};
// ponytail: name-based quality heuristic; voice names vary by phone, so it only ranks, never excludes.
export function bestVoice<T extends Voice>(voices:T[]):T|undefined{
 return voices.filter(v=>region(v.lang)>0).sort((a,b)=>(natural.test(b.name)?10:0)+region(b.lang)-(natural.test(a.name)?10:0)-region(a.lang))[0];
}
// Short utterances avoid Chrome cutting long speech after ~15 s and leave natural pauses.
export function sentences(text:string):string[]{
 return (text.match(/[^.!?…]+(?:[.!?…]+["»”]?|$)/g)??[]).map(s=>s.trim()).filter(Boolean);
}

let voices:SpeechSynthesisVoice[]=[];
if(typeof window!=='undefined'&&'speechSynthesis' in window){
 const load=()=>{voices=window.speechSynthesis.getVoices();};
 load();window.speechSynthesis.addEventListener?.('voiceschanged',load);
}
const failedRecordings=new Set<string>();

function speakText(text:string,on:Events,isLive:()=>boolean){
 if(!('speechSynthesis' in window)){on.error('No se puede reproducir la voz en este celular. Podés leer la historia.');return;}
 const parts=sentences(text),voice=bestVoice(voices);
 parts.forEach((part,i)=>{
  const u=new SpeechSynthesisUtterance(part);
  u.lang=voice?.lang??'es-UY';u.rate=.9;if(voice)u.voice=voice;
  if(i===0)u.onstart=()=>{if(isLive())on.start();};
  if(i===parts.length-1)u.onend=()=>{if(isLive())on.end();};
  u.onerror=e=>{if(isLive()&&e.error!=='canceled'&&e.error!=='interrupted'){window.speechSynthesis.cancel();on.error('No se pudo reproducir. Probá de nuevo o leé la historia.');}};
  try{window.speechSynthesis.speak(u);}catch{on.error('No se pudo reproducir. Podés leer la historia.');}
 });
}

/** Starts narrating and returns a function that stops it. */
export function narrate(stop:{story:string;audio?:string},on:Events):()=>void{
 let live=true;const isLive=()=>live;
 if('speechSynthesis' in window)window.speechSynthesis.cancel();
 let player:HTMLAudioElement|null=null;
 if(stop.audio&&!failedRecordings.has(stop.audio)){
  const src=stop.audio;
  player=new Audio(src);
  player.onplaying=()=>{if(live)on.start();};
  player.onended=()=>{if(live)on.end();};
  // Recording unavailable (offline, missing file): fall back to the phone's voice.
  const fallback=()=>{if(!live||failedRecordings.has(src))return;failedRecordings.add(src);player=null;speakText(stop.story,on,isLive);};
  player.onerror=fallback;
  player.play().catch(e=>{if((e as Error)?.name!=='AbortError')fallback();});
 }else speakText(stop.story,on,isLive);
 return()=>{live=false;player?.pause();if('speechSynthesis' in window)window.speechSynthesis.cancel();};
}
