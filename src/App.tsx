import {useState,useEffect,useRef,useMemo,Fragment} from 'react';
import {stops,type Stop} from './stops';
import {distance,directions,bearing,formatDistance,type Position} from './geo';
import ConfirmButton from './Confirm';
import TourMap,{LocationMap} from './Map';
import StopCards,{useProximity,isNearby,StopPhoto} from './StopCards';
import {useParking,ParkingPanel,hotel,hotelDirections,coordinateDirections} from './Parking';
type Page='home'|'tour'|'camera'|'story'|'help'|'places'|'lost';
const lighthouse=<svg viewBox="0 0 320 160" aria-hidden="true"><g fill="none" stroke="#28483f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 139Q50 130 82 139T155 139T230 139T313 139M128 130L140 50H180L192 130M135 50H185V42H135ZM145 42V20H175V42M141 20L160 6L180 20M155 130V106H169V130M152 70H168V82H152ZM26 132V91L59 69L92 91V132M23 92H95M45 132V110H59V132M208 132V83L240 60L274 83V132M205 84H278M233 132V108H248V132M281 130V104H310V130"/><path d="M15 148L305 148M35 155L90 155M111 155L175 155M220 155L280 155" opacity=".45"/></g></svg>;
const icons={
 home:'M3 11l9-8 9 8M5 9.5V20h14V9.5',
 pin:'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
 car:'M4 16v-4l2.5-5h11L20 12v4zM4 12h16M7 16v2.5M17 16v2.5',
 help:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17.5v.01',
 road:'M4 20L8 4M20 20L16 4M12 6v2M12 11v2M12 16v2',
 play:'M7 4.5v15l12-7.5z',
 stop:'M6 6h12v12H6z',
 next:'M5 12h14M13 6l6 6-6 6',
 prev:'M19 12H5M11 6l-6 6 6 6',
 route:'M3 11l18-8-8 18-2-8z',
 check:'M5 12.5l4.5 4.5L19 7',
 restart:'M4 4v5h5M4.6 9A8 8 0 1 1 4 13',
} as const;
function Icon({name}:{name:keyof typeof icons}){return <svg className={'icon'+(name==='play'||name==='stop'?' solid':'')} viewBox="0 0 24 24" aria-hidden="true"><path d={icons[name]}/></svg>;}
function PermissionHelp({kind='location'}:{kind?:'location'|'camera'}){
 const name=kind==='location'?'Ubicación':'Cámara';
 return <details className="guide-details permission-help">
  <summary>{kind==='location'?'Ayuda con la ubicación':'Ayuda con la cámara'}</summary>
  <ol>
   <li>Tocá el símbolo de ajustes junto a la dirección de esta página.</li>
   <li>Buscá <strong>Permisos</strong>.</li>
   <li>Elegí <strong>{name} → Permitir</strong>.</li>
   <li>Volvé y tocá <strong>Reintentar</strong>.</li>
  </ol>
  <p>Si no lo encontrás, revisá el permiso en los Ajustes del celular.</p>
 </details>;
}
function loadProgress():number[]{try{const value=JSON.parse(localStorage.getItem('colonia-visited')||'[]');return Array.isArray(value)?value.filter((v:unknown)=>typeof v==='number'&&stops.some(s=>s.id===v)):[];}catch{return [];}}
function readPreference(key:string){try{return localStorage.getItem(key);}catch{return null;}}
function storePreference(key:string,value:string){try{localStorage.setItem(key,value);}catch{}}
function initialDay():8|9{return readPreference('colonia-day')==='9'?9:8;}
function initialStop(){const d=initialDay(),n=Number(readPreference('colonia-stop'));return stops.some(s=>s.id===n&&s.day===d)?n:stops.find(s=>s.day===d)!.id;}
function readHomeDestination(){
 const fromLink=new URLSearchParams(window.location.hash.slice(1)).get('casa')?.trim();
 return fromLink&&fromLink.length<=240?fromLink:readPreference('colonia-home-destination')||'';
}
export default function App(){
const [homeDestination]=useState(readHomeDestination);
useEffect(()=>{
 const params=new URLSearchParams(window.location.hash.slice(1));
 if(!params.has('casa'))return;
 if(homeDestination)storePreference('colonia-home-destination',homeDestination);
 params.delete('casa');
 window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search+(params.size?'#'+params.toString():''));
},[homeDestination]);
const [page,setPage]=useState<Page>('home'),[day,setDay]=useState<8|9>(initialDay),[id,setId]=useState(initialStop),[visited,setVisited]=useState<number[]>(loadProgress),[pos,setPos]=useState<Position|null>(null),[gps,setGps]=useState('Ubicación desactivada'),[gpsEnabled,setGpsEnabled]=useState(false),[gpsAttempt,setGpsAttempt]=useState(0),[gpsState,setGpsState]=useState<'idle'|'locating'|'active'|'denied'|'error'>('idle'),[large,setLarge]=useState(()=>readPreference('colonia-large')==='true'),[playing,setPlaying]=useState(false),[mapOpen,setMapOpen]=useState(false),[placesMapOpen,setPlacesMapOpen]=useState(false),[returnPage,setReturnPage]=useState<'home'|'tour'>('home'),[audioError,setAudioError]=useState(''),[cameraError,setCameraError]=useState(''),[cameraReady,setCameraReady]=useState(false),[cameraRequested,setCameraRequested]=useState(false),[cameraAttempt,setCameraAttempt]=useState(0),[tutorialReturn,setTutorialReturn]=useState<'home'|'help'|'tour'|'lost'>('home'),[tutorialOpen,setTutorialOpen]=useState(()=>readPreference('colonia-permissions-intro-v1')!=='seen'),[heading,setHeading]=useState<number|null>(null),[auto,setAuto]=useState(false);
const parking=useParking();
const titleRef=useRef<HTMLHeadingElement>(null),speechVersion=useRef(0);
const firstRender=useRef(true);
const video=useRef<HTMLVideoElement>(null),speech=useRef<SpeechSynthesisUtterance|null>(null),stream=useRef<MediaStream|null>(null),fired=useRef(false);
const route=useMemo(()=>stops.filter(s=>s.day===day),[day]),stop=stops.find(s=>s.id===id)??route[0];
const livePos=gpsState==='active'?pos:null;
const meters=livePos?distance(livePos,stop):null,near=isNearby(livePos,stop),angle=livePos?bearing(livePos,stop):null;
const completed=route.filter(s=>visited.includes(s.id)).length;
const stopIndex=route.findIndex(s=>s.id===id),prevStop=route[stopIndex-1],nextStop=route[stopIndex+1];
const proximity=useProximity(route,gpsState==='active'?pos:null,visited,!tutorialOpen&&(page==='tour'||page==='camera'||page==='story'));
const aligned=near&&meters!==null&&meters>=8&&heading!==null&&angle!==null&&Math.abs((heading-angle+540)%360-180)<=25;
function haltAudio(){
 speechVersion.current+=1;
 if('speechSynthesis' in window)window.speechSynthesis.cancel();
 speech.current=null;setPlaying(false);
}
function requestGps(){storePreference('colonia-location-skipped','false');setGps('Buscando tu ubicación…');setGpsState('locating');setGpsEnabled(true);setGpsAttempt(v=>v+1);}
function finishTutorial(skip=false){storePreference('colonia-permissions-intro-v1','seen');if(skip){storePreference('colonia-location-skipped','true');setGpsEnabled(false);setPos(null);setGpsState('idle');setGps('Ubicación desactivada');}else storePreference('colonia-location-skipped','false');setTutorialOpen(false);setPage(tutorialReturn);window.scrollTo(0,0);}
function requestCamera(){setCameraRequested(true);setCameraAttempt(v=>v+1);}
function go(next:Page){
 haltAudio();setAudioError('');
 if((next==='places'||next==='help')&&page!=='places'&&page!=='help'&&page!=='lost')setReturnPage(page==='home'?'home':'tour');
 if(next==='tour'&&!gpsEnabled&&readPreference('colonia-location-skipped')!=='true')requestGps();
 setPage(next);window.scrollTo(0,0);
}
function saveVisited(v:number[]){setVisited(v);storePreference('colonia-visited',JSON.stringify(v));}
function choose(d:8|9){
 setDay(d);const list=stops.filter(s=>s.day===d);
 if(list.every(s=>visited.includes(s.id)))saveVisited(visited.filter(v=>!list.some(s=>s.id===v)));
 setId((list.find(s=>!visited.includes(s.id))??list[0]).id);setMapOpen(false);go('tour');
}
function restart(d:8|9){
 const list=stops.filter(s=>s.day===d);saveVisited(visited.filter(v=>!list.some(s=>s.id===v)));
 if(d===day)setId(list[0].id);
}
function speak(target:Stop=stop){
 if(!('speechSynthesis' in window)){setAudioError('No se puede reproducir la voz en este navegador. Podés leer la historia.');return;}
 haltAudio();setAudioError('');
 const version=speechVersion.current,u=new SpeechSynthesisUtterance(target.story);
 u.lang='es-UY';u.rate=.87;
 const voices=window.speechSynthesis.getVoices();
 const voice=voices.find(x=>x.lang.toLowerCase()==='es-uy')??voices.find(x=>x.lang.toLowerCase()==='es-ar')??voices.find(x=>x.lang.toLowerCase().startsWith('es'));
 if(voice)u.voice=voice;
 u.onstart=()=>{if(version===speechVersion.current){setPlaying(true);}};
 u.onend=()=>{if(version===speechVersion.current){setPlaying(false);speech.current=null;}};
 u.onerror=e=>{if(version!==speechVersion.current)return;setPlaying(false);speech.current=null;if(e.error!=='canceled'&&e.error!=='interrupted')setAudioError('No se pudo reproducir. Probá de nuevo o leé la historia.');};
 speech.current=u;
 try{window.speechSynthesis.speak(u);}catch{setAudioError('No se pudo reproducir. Podés leer la historia.');}
}
// ponytail: stop instead of pause; speechSynthesis.pause() is ignored on many Android phones.
function toggleAudio(){if(playing)haltAudio();else speak();}
function openStory(n:number){const target=route.find(s=>s.id===n);if(!target)return;setId(n);go('story');speak(target);}
function openCamera(n:number){setId(n);setCameraRequested(false);setCameraReady(false);setCameraError('');setAuto(false);go('camera');}
function complete(){
 const updated=Array.from(new Set([...visited,id]));saveVisited(updated);
 const i=route.findIndex(s=>s.id===id);
 const next=route.slice(i+1).find(s=>!updated.includes(s.id))??route.find(s=>!updated.includes(s.id));
 if(next){setId(next.id);go('tour');}else go('home');
}
function pickStop(n:number){setId(n);setMapOpen(false);window.scrollTo(0,0);}
useEffect(()=>{storePreference('colonia-day',String(day));storePreference('colonia-stop',String(id));},[day,id]);
useEffect(()=>{storePreference('colonia-large',String(large));},[large]);
useEffect(()=>{if(firstRender.current){firstRender.current=false;return;}titleRef.current?.focus({preventScroll:true});},[page,day,id,tutorialOpen]);
useEffect(()=>{
 if(!gpsEnabled)return;
 if(!window.isSecureContext||!navigator.geolocation){setPos(null);setGpsState('error');setGps('GPS no disponible en este navegador.');return;}
 let disposed=false;
 setGps('Buscando tu ubicación…');setGpsState('locating');
 const watch=navigator.geolocation.watchPosition(p=>{
  if(disposed)return;
  setPos({lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy});
  setGps('Ubicación activa');setGpsState('active');
 },e=>{
  if(disposed)return;
  setPos(null);
  setGpsState(e.code===1?'denied':'error');
  setGps(e.code===1?'El navegador no permite acceder a tu ubicación.':e.code===2?'No hay señal de ubicación. Activá el GPS del celular.':'No se pudo localizar el celular. Volvé a intentar.');
 },{enableHighAccuracy:true,maximumAge:5000,timeout:15000});
 return()=>{disposed=true;navigator.geolocation.clearWatch(watch);};
},[gpsEnabled,gpsAttempt]);
useEffect(()=>{
 if(!gpsEnabled)return;
 let disposed=false,permission:PermissionStatus|undefined;
 let previous:PermissionState|undefined;
 function changed(){
  if(disposed||!permission)return;
  const current=permission.state;
  if(current==='granted'&&previous!==undefined&&previous!=='granted'){
   setGpsAttempt(v=>v+1);
  }else if(current==='denied'&&previous!==current){
   setPos(null);setGpsState('denied');setGps('El navegador no permite acceder a tu ubicación.');
  }
  previous=current;
 }
 if(navigator.permissions?.query){
  navigator.permissions.query({name:'geolocation'}).then(p=>{
   if(disposed)return;
   permission=p;previous=p.state;
   p.addEventListener('change',changed);
  }).catch(()=>{/* Algunos navegadores no exponen el permiso GPS. */});
 }
 function resume(){if(!disposed&&document.visibilityState==='visible')setGpsAttempt(v=>v+1);}
 document.addEventListener('visibilitychange',resume);
 return()=>{disposed=true;permission?.removeEventListener('change',changed);document.removeEventListener('visibilitychange',resume);};
},[gpsEnabled]);
useEffect(()=>{if(page!=='camera'||!cameraRequested)return;let disposed=false;setCameraReady(false);setCameraError('');setHeading(null);setAuto(false);fired.current=false;
if(!navigator.mediaDevices?.getUserMedia)setCameraError('Cámara no disponible. Podés escuchar sin cámara.');else navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false}).then(s=>{if(disposed){s.getTracks().forEach(t=>t.stop());return;}stream.current=s;if(video.current){video.current.srcObject=s;video.current.play().then(()=>setCameraReady(true)).catch(()=>setCameraError('No se pudo mostrar la cámara.'));}}).catch(()=>setCameraError('No pudimos abrir la cámara. Revisá el permiso o escuchá sin cámara.'));
const orient=(e:DeviceOrientationEvent)=>{const compass=(e as DeviceOrientationEvent&{webkitCompassHeading?:number}).webkitCompassHeading;if(typeof compass==='number'&&Number.isFinite(compass))setHeading(compass);else if(e.absolute&&e.alpha!==null)setHeading((360-e.alpha)%360);};
window.addEventListener('deviceorientation',orient);window.addEventListener('deviceorientationabsolute',orient);return()=>{disposed=true;stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;window.removeEventListener('deviceorientation',orient);window.removeEventListener('deviceorientationabsolute',orient);};},[page,id,cameraRequested,cameraAttempt]);
async function enableCompass(){try{const event=window.DeviceOrientationEvent as typeof DeviceOrientationEvent&{requestPermission?:()=>Promise<string>};if(event?.requestPermission&&await event.requestPermission()!=='granted'){setCameraError('No se permitió el movimiento del celular. Podés escuchar sin apuntar.');return;}setAuto(true);if(!gpsEnabled||gpsState==='denied'||gpsState==='error')requestGps();}catch{setCameraError('No se pudo activar la brújula. Usá el botón de escuchar.');}}
useEffect(()=>{if(page!=='camera'||!auto||!cameraReady||!aligned||fired.current)return;const timer=window.setTimeout(()=>{fired.current=true;setPage('story');window.scrollTo(0,0);speak();},1200);return()=>clearTimeout(timer);},[page,auto,cameraReady,aligned,id]);
useEffect(()=>()=>{if('speechSynthesis' in window)window.speechSynthesis.cancel();},[]);
const helpSearch=(query:string)=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query+' Barrio Histórico Colonia del Sacramento Uruguay');
const remainingAfterCurrent=route.some(s=>s.id!==id&&!visited.includes(s.id));
if(tutorialOpen)return <main className={'guide onboarding'+(large?' large':'')} style={{paddingTop:12}}>
 <div className="welcome" style={{textAlign:'center'}}><div className="hero welcome-art" style={{padding:'12px 0 0'}}>{lighthouse}</div><p className="eyebrow">COLONIA A TU RITMO</p></div>
 <section className="permission-welcome" aria-labelledby="permission-title">
  <h1 id="permission-title" ref={titleRef} tabIndex={-1}>Antes de empezar</h1>
  {gpsState==='active'?<>
   <p className="status" role="status">✓ ¡Listo! Ubicación activada.</p>
   <button className="primary hero-action" onClick={()=>finishTutorial()}>Entrar al paseo</button>
  </>:<>
   <p>Activá tu ubicación para que podamos guiarte.</p>
   <p>En el aviso, elegí <strong>Preciso</strong> y <strong>Para siempre</strong> si aparecen. Tocá <strong>Permitir</strong>.</p>
   <button className="primary hero-action" disabled={gpsState==='locating'} onClick={requestGps}>{gpsState==='locating'?'Buscando ubicación…':gpsState==='denied'||gpsState==='error'?'Reintentar':'Activar mi ubicación'}</button>
   {(gpsState==='denied'||gpsState==='error')&&<><p className="note" role="status">No pudimos encontrar tu ubicación.</p><PermissionHelp/></>}
   <button className="secondary" onClick={()=>finishTutorial(true)}>Continuar sin ubicación</button>
  </>}
 </section>
</main>;
return <main className={'guide'+(large?' large':'')}>
 <div className="sr-only" role="status" aria-live="polite">{proximity.announcement}</div>
 <header className="guide-header"><nav aria-label="Navegación principal" className="guide-nav">
  <button className="nav-item" aria-current={page==='home'?'page':undefined} onClick={()=>go('home')}><Icon name="home"/>Inicio</button>
  <button className="nav-item" aria-current={page==='tour'||page==='camera'||page==='story'?'page':undefined} onClick={()=>go('tour')}><Icon name="pin"/>Paseo</button>
  <button className="nav-item" aria-current={page==='places'?'page':undefined} onClick={()=>go('places')}><Icon name="car"/>Auto y hotel</button>
  <button className="nav-item" aria-current={page==='help'||page==='lost'?'page':undefined} onClick={()=>go('help')}><Icon name="help"/>Ayuda</button>
  {(page==='home'||page==='places'||page==='help')&&<>
  <a className="nav-item arrival-nav" href={'https://waze.com/ul?'+new URLSearchParams({ll:hotel.lat+','+hotel.lng,navigate:'yes',utm_source:'colonia-a-tu-ritmo'}).toString()} aria-label="Llegar a Colonia: abrir Waze hacia el hotel Dazzler desde tu ubicación"><Icon name="road"/>Llegar a Colonia</a>
  <a className="nav-item arrival-nav" href={'https://waze.com/ul?'+new URLSearchParams({...homeDestination?{q:homeDestination}:{favorite:'home'},navigate:'yes',utm_source:'colonia-a-tu-ritmo'}).toString()} aria-label="Volver a casa en Waze"><Icon name="home"/>Volver a casa</a>
  </>}
 </nav></header>
 {page==='home'&&<>
  <div className="welcome"><div className="hero welcome-art" style={{padding:'12px 0 0'}}>{lighthouse}</div><p className="eyebrow">BARRIO HISTÓRICO · URUGUAY</p><h1 ref={titleRef} tabIndex={-1}>Colonia a tu ritmo</h1><p>Un paseo para descubrir, escuchar y disfrutar sin apuro.</p></div>
  <h2>¿Qué día quieren recorrer?</h2>
  {([8,9] as const).map(d=>{const list=stops.filter(s=>s.day===d),done=list.filter(s=>visited.includes(s.id)).length;return <Fragment key={d}><button className={'day'+(d===9?' blue':'')} onClick={()=>choose(d)}><strong>{d} de diciembre</strong><span>{d===8?'Historia colonial':'Cultura y arquitectura'}</span><small>{done} de {list.length} paradas visitadas{done===list.length?' · Paseo completo':''}</small><span className="day-action">{done===0?'Comenzar paseo':done===list.length?'Volver a recorrer':'Continuar paseo'} →</span></button>{done>0&&done<list.length&&<ConfirmButton question={'¿Empezar de nuevo el paseo del '+d+'? Se borran las paradas visitadas.'} yes="Sí, empezar de nuevo" onConfirm={()=>restart(d)}><Icon name="restart"/>Empezar de nuevo el {d}</ConfirmButton>}</Fragment>;})}
  {!parking.parked&&<button className="secondary" onClick={()=>go('places')}>Guardar dónde dejé el auto</button>}
 </>}
 {page==='tour'&&<>
  <p className="step">Parada {stopIndex+1} de {route.length}{visited.includes(id)?' · Ya la visitaste':''}</p>
  <h1 ref={titleRef} tabIndex={-1}>{stop.name}</h1>
  {gpsState==='idle'||gpsState==='denied'||gpsState==='error'?<div className="where where-off">
   <p role="status">{gpsState==='idle'?'Activá tu ubicación para saber cuánto falta.':'No encontramos tu ubicación.'}</p>
   <button className="location-action" onClick={()=>{setTutorialReturn('tour');setTutorialOpen(true);window.scrollTo(0,0);}}>{gpsState==='idle'?'Activar ubicación':'Reintentar ubicación'}</button>
  </div>:<p role="status" className={'where'+(near?' where-here':'')}>
   {near?<><Icon name="check"/>Llegaste. Estás junto a este lugar.</>:gpsState==='active'&&meters!==null?'Estás a '+formatDistance(meters)+' de este lugar.':gps}
   {gpsState==='active'&&livePos&&livePos.accuracy>40&&<small>La ubicación es poco precisa. Guiate por la foto.</small>}
  </p>}
  <StopPhoto key={stop.id} stop={stop}/>
  <p className="look">Buscá {stop.landmark}.</p>
  {stop.note&&<p className="note">{stop.note}</p>}
  {near?<>
   <button className="primary hero-action" onClick={()=>openStory(id)}><Icon name="play"/>Escuchar la historia</button>
   <a className="secondary" href={directions(stop,livePos)} target="_blank" rel="noreferrer"><Icon name="route"/>Cómo llegar</a>
  </>:<>
   <a className="primary hero-action" href={directions(stop,livePos)} target="_blank" rel="noreferrer"><Icon name="route"/>Cómo llegar caminando</a>
   <button className="secondary" onClick={()=>openStory(id)}><Icon name="play"/>Escuchar la historia</button>
  </>}
  {proximity.nearby.some(s=>s.id!==id)&&<aside className="arrival" aria-label="Otras paradas cercanas"><strong>También estás cerca de:</strong>{proximity.nearby.filter(s=>s.id!==id).map(s=><button key={s.id} className="arrival-link" onClick={()=>openStory(s.id)}>{s.name} · Escuchar la historia</button>)}</aside>}
  <nav className="pager" aria-label="Cambiar de parada">
   {prevStop?<button className="secondary" onClick={()=>pickStop(prevStop.id)}><Icon name="prev"/><span className="pager-text">Anterior<small>{prevStop.name}</small></span></button>:<span/>}
   {nextStop?<button className="secondary pager-next" onClick={()=>pickStop(nextStop.id)}><span className="pager-text">Siguiente<small>{nextStop.name}</small></span><Icon name="next"/></button>:<span/>}
  </nav>
  <details className="guide-details" open={mapOpen} onToggle={e=>setMapOpen(e.currentTarget.open)}><summary>Ver todas las paradas y el mapa</summary>
   {mapOpen&&<TourMap stops={route} selected={id} position={livePos} onSelect={pickStop} parked={parking.parked}/>}
   <StopCards route={route} selected={id} position={livePos} visited={visited} onSelect={pickStop}/>
  </details>
  <details className="guide-details"><summary>Más opciones</summary>
   <button className="secondary" onClick={()=>openCamera(id)}>Explorar con la cámara</button>
  </details>
  <ConfirmButton question="¿Terminar el paseo? La próxima vez empieza desde la primera parada." yes="Sí, terminar el paseo" no="No, seguir paseando" onConfirm={()=>{restart(day);go('home');}}><Icon name="stop"/>Terminar el paseo</ConfirmButton>
 </>}
 {page==='camera'&&<>
  <button className="back-link" onClick={()=>go('tour')}>← Volver al paseo</button>
  <h1 ref={titleRef} tabIndex={-1}>{cameraRequested?'Apuntá hacia '+stop.landmark:'Explorar con la cámara'}</h1>
  {!cameraRequested?<><p>Cuando el celular te pregunte, tocá <strong>Permitir</strong>.</p><button className="primary" onClick={requestCamera}>Activar cámara</button></>:<>
   {!cameraError&&<p>Detenete antes de usar la cámara.</p>}
   <div className="camera" hidden={!!cameraError}><video ref={video} muted playsInline autoPlay/><div className="frame" aria-hidden="true"/></div>
   <p role="status">{cameraError||(aligned?'Estás apuntando al lugar.':cameraReady?'Apuntá al monumento.':'Abriendo cámara…')}</p>
   {cameraError&&<><button className="primary" onClick={requestCamera}>Reintentar cámara</button><PermissionHelp kind="camera"/></>}
   {cameraReady&&!cameraError&&<button className="primary" disabled={auto} onClick={enableCompass}>{auto?'Audio al apuntar activado':'Activar audio al apuntar'}</button>}
   {auto&&!cameraError&&<p className="muted">{heading===null?'Si no funciona, tocá Escuchar sin cámara.':'La dirección es aproximada.'}</p>}
  </>}
  <button className="secondary" onClick={()=>openStory(id)}><Icon name="play"/>Escuchar sin cámara</button>
 </>}
 {page==='story'&&<>
  <button className="back-link" onClick={()=>go('tour')}>← Volver al paseo</button>
  <p className="step">Parada {stopIndex+1} de {route.length}</p>
  <h1 ref={titleRef} tabIndex={-1}>{stop.name}</h1>
  <div className="audio accessible-player">
   <button className="primary hero-action" onClick={toggleAudio}>{playing?<><Icon name="stop"/>Detener audio</>:<><Icon name="play"/>Escuchar la historia</>}</button>
   <button className="secondary" onClick={()=>speak()}><Icon name="restart"/>Repetir desde el inicio</button>
  </div>
  {audioError&&<p role="status" className="note">{audioError}</p>}
  <button className={playing?'secondary hero-action':'primary hero-action'} onClick={complete}><Icon name="check"/>{remainingAfterCurrent?'Marcar visitada y continuar':'Marcar visitada y terminar'}</button>
  <details className="guide-details" open={audioError?true:undefined}><summary>Leer la historia completa</summary><p className="story">{stop.story}</p>{stop.note&&<p className="note">{stop.note}</p>}<StopPhoto key={stop.id} stop={stop}/><a className="source" href={stop.source} target="_blank" rel="noreferrer">Fuente histórica</a></details>
 </>}
 {page==='places'&&<>
  <button className="back-link" onClick={()=>go(returnPage)}>← Volver {returnPage==='home'?'al inicio':'al paseo'}</button>
  <h1 ref={titleRef} tabIndex={-1}>Auto y hotel</h1>
  <ParkingPanel parking={parking}/>
  <section className="utility"><h2>Tu hotel</h2><p><strong>{hotel.name}</strong><br/>{hotel.address}</p><a className="primary" href={hotelDirections('driving')} target="_blank" rel="noreferrer">Volver al hotel en auto</a><a className="secondary" href={hotelDirections('walking')} target="_blank" rel="noreferrer">Volver al hotel a pie</a><a className="secondary" href="tel:+59845235800">Llamar a recepción</a></section>
  <button className="secondary" aria-expanded={placesMapOpen} onClick={()=>setPlacesMapOpen(v=>!v)}>{placesMapOpen?"Ocultar mapa":"Ver hotel y auto en el mapa"}</button>{placesMapOpen&&<TourMap stops={route} selected={id} position={livePos} parked={parking.parked} overview onSelect={n=>{setId(n);go('tour');}}/>}
 </>}
 {page==='lost'&&<>
  <button className="back-link" onClick={()=>go('help')}>← Volver a Ayuda</button>
  <h1 ref={titleRef} tabIndex={-1}>¿Dónde estoy?</h1>
  {livePos?<><p className="status" role="status">📍 El punto azul muestra dónde estás.</p><LocationMap position={livePos}/>{livePos.accuracy>40&&<p className="note">Ubicación aproximada.</p>}<a className="primary" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(livePos.lat+','+livePos.lng)} target="_blank" rel="noreferrer">Ver mi ubicación en Google Maps</a></>:gpsState==='locating'?<p className="status" role="status">Buscando tu ubicación…</p>:<section className="location-warning"><h2>Ubicación no disponible</h2><button className="location-action" onClick={()=>{setTutorialReturn('lost');setTutorialOpen(true);window.scrollTo(0,0);}}>Activar mi ubicación</button></section>}
  <button className="secondary" onClick={()=>go('places')}>Encontrar mi auto o mi hotel</button>
  <button className="secondary" onClick={()=>go('tour')}>Volver al paseo</button>
 </>}
 {page==='help'&&<>
  <button className="back-link" onClick={()=>go(returnPage)}>← Volver {returnPage==='home'?'al inicio':'al paseo'}</button>
  <h1 ref={titleRef} tabIndex={-1}>¿Qué necesitás?</h1>
  <a className="emergency" href="tel:911">📞 Emergencia: llamar al 911</a>
  <button className="primary" onClick={()=>{go('lost');if(!livePos&&gpsState!=='locating'&&readPreference('colonia-location-skipped')!=='true')requestGps();}}>Me perdí · ¿Dónde estoy?</button>
  <button className="secondary" onClick={()=>go('places')}>Encontrar mi auto o mi hotel</button>
  <a className="secondary" href={helpSearch('cafeterías')} target="_blank" rel="noreferrer">Necesito descansar</a>
  <a className="secondary" href={helpSearch('baños públicos')} target="_blank" rel="noreferrer">Buscar un baño</a>
  <button className="secondary" onClick={()=>setLarge(v=>!v)} aria-pressed={large}>{large?'Aa Usar letra normal':'Aa Agrandar la letra'}</button>
  <details className="guide-details"><summary>Permisos del celular</summary>
   <p role="status">{gpsState==='active'?'Ubicación activada':gpsState==='locating'?'Buscando ubicación…':'Ubicación desactivada'}</p>
   <button className="secondary" onClick={()=>{setTutorialReturn('help');setTutorialOpen(true);window.scrollTo(0,0);}}>{gpsState==='active'?'Ver instrucciones de ubicación':'Activar mi ubicación'}</button>
   <PermissionHelp kind="camera"/>
  </details>
 </>}
 <footer>Colonia a tu ritmo · Paseo autoguiado</footer>
</main>;
}
