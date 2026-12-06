import {useState,useEffect,useRef,useMemo} from 'react';
import {stops,type Stop} from './stops';
import {distance,directions,bearing,type Position} from './geo';
import TourMap from './Map';
import StopCards,{useProximity,isNearby,StopPhoto} from './StopCards';
import {useParking,ParkingPanel,hotel,hotelDirections,coordinateDirections} from './Parking';
type Page='home'|'tour'|'camera'|'story'|'help'|'places';
function PermissionHelp({kind='location'}:{kind?:'location'|'camera'}){
 const name=kind==='location'?'Ubicación':'Cámara';
 return <details className="guide-details permission-help">
  <summary>¿No aparece el aviso o toqué No permitir?</summary>
  <ol>
   <li>Arriba de la pantalla, junto a la dirección de esta página, tocá el símbolo de ajustes o el menú del navegador.</li>
   <li>Buscá <strong>Permisos</strong> o <strong>Configuración del sitio</strong>.</li>
   <li>Elegí <strong>{name}</strong> y después <strong>Permitir</strong>.</li>
   <li>Volvé a esta página y tocá <strong>Reintentar</strong>.</li>
  </ol>
  <p>Si no encontrás esa opción, abrí los Ajustes del celular, buscá tu navegador (Chrome, Brave o Safari) y revisá el permiso de {name.toLowerCase()}. Para la ubicación, activá también la localización del celular.</p>
  <p>Los nombres pueden cambiar según el celular. No hace falta activar el micrófono ni otros permisos.</p>
 </details>;
}
function loadProgress():number[]{try{const value=JSON.parse(localStorage.getItem('colonia-visited')||'[]');return Array.isArray(value)?value.filter((v:unknown)=>typeof v==='number'&&stops.some(s=>s.id===v)):[];}catch{return [];}}
function readPreference(key:string){try{return localStorage.getItem(key);}catch{return null;}}
function storePreference(key:string,value:string){try{localStorage.setItem(key,value);}catch{}}
function initialDay():8|9{return readPreference('colonia-day')==='9'?9:8;}
function initialStop(){const d=initialDay(),n=Number(readPreference('colonia-stop'));return stops.some(s=>s.id===n&&s.day===d)?n:stops.find(s=>s.day===d)!.id;}
export default function App(){
const [page,setPage]=useState<Page>('home'),[day,setDay]=useState<8|9>(initialDay),[id,setId]=useState(initialStop),[visited,setVisited]=useState<number[]>(loadProgress),[pos,setPos]=useState<Position|null>(null),[gps,setGps]=useState('Buscando tu ubicación…'),[gpsEnabled,setGpsEnabled]=useState(false),[gpsAttempt,setGpsAttempt]=useState(0),[gpsState,setGpsState]=useState<'idle'|'locating'|'active'|'denied'|'error'>('idle'),[large,setLarge]=useState(()=>readPreference('colonia-large')==='true'),[playing,setPlaying]=useState(false),[paused,setPaused]=useState(false),[mapOpen,setMapOpen]=useState(false),[placesMapOpen,setPlacesMapOpen]=useState(false),[returnPage,setReturnPage]=useState<'home'|'tour'>('home'),[audioError,setAudioError]=useState(''),[cameraError,setCameraError]=useState(''),[cameraReady,setCameraReady]=useState(false),[cameraRequested,setCameraRequested]=useState(false),[cameraAttempt,setCameraAttempt]=useState(0),[tutorialOpen,setTutorialOpen]=useState(()=>readPreference('colonia-permissions-intro-v1')!=='seen'),[heading,setHeading]=useState<number|null>(null),[auto,setAuto]=useState(false);
const parking=useParking();
const titleRef=useRef<HTMLHeadingElement>(null),speechVersion=useRef(0);
const firstRender=useRef(true);
const video=useRef<HTMLVideoElement>(null),speech=useRef<SpeechSynthesisUtterance|null>(null),stream=useRef<MediaStream|null>(null),fired=useRef(false);
const route=useMemo(()=>stops.filter(s=>s.day===day),[day]),stop=stops.find(s=>s.id===id)??route[0];
const livePos=gpsState==='active'?pos:null;
const meters=livePos?distance(livePos,stop):null,near=isNearby(livePos,stop),angle=livePos?bearing(livePos,stop):null;
const completed=route.filter(s=>visited.includes(s.id)).length;
const dayDone=completed===route.length;
const proximity=useProximity(route,gpsState==='active'?pos:null,visited,!tutorialOpen&&(page==='tour'||page==='camera'||page==='story'));
const aligned=near&&meters!==null&&meters>=8&&heading!==null&&angle!==null&&Math.abs((heading-angle+540)%360-180)<=25;
function haltAudio(){
 speechVersion.current+=1;
 if('speechSynthesis' in window)window.speechSynthesis.cancel();
 speech.current=null;setPlaying(false);setPaused(false);
}
function requestGps(){setGps('Buscando tu ubicación…');setGpsState('locating');setGpsEnabled(true);setGpsAttempt(v=>v+1);}
function finishTutorial(){storePreference('colonia-permissions-intro-v1','seen');setTutorialOpen(false);setPage('home');window.scrollTo(0,0);}
function requestCamera(){setCameraRequested(true);setCameraAttempt(v=>v+1);}
function go(next:Page){
 haltAudio();setAudioError('');
 if((next==='places'||next==='help')&&page!=='places'&&page!=='help')setReturnPage(page==='home'?'home':'tour');
 if(next==='tour'&&!gpsEnabled)requestGps();
 setPage(next);window.scrollTo(0,0);
}
function selectStop(n:number){setId(n);}
function choose(d:8|9){
 setDay(d);const list=stops.filter(s=>s.day===d);
 setId((list.find(s=>!visited.includes(s.id))??list[0]).id);setMapOpen(false);go('tour');
}
function speak(target:Stop=stop){
 if(!('speechSynthesis' in window)){setAudioError('No se puede reproducir la voz en este navegador. Podés leer la historia.');return;}
 haltAudio();setAudioError('');
 const version=speechVersion.current,u=new SpeechSynthesisUtterance(target.story);
 u.lang='es-UY';u.rate=.87;
 const voices=window.speechSynthesis.getVoices();
 const voice=voices.find(x=>x.lang.toLowerCase()==='es-uy')??voices.find(x=>x.lang.toLowerCase()==='es-ar')??voices.find(x=>x.lang.toLowerCase().startsWith('es'));
 if(voice)u.voice=voice;
 u.onstart=()=>{if(version===speechVersion.current){setPlaying(true);setPaused(false);}};
 u.onpause=()=>{if(version===speechVersion.current)setPaused(true);};
 u.onresume=()=>{if(version===speechVersion.current)setPaused(false);};
 u.onend=()=>{if(version===speechVersion.current){setPlaying(false);setPaused(false);speech.current=null;}};
 u.onerror=e=>{if(version!==speechVersion.current)return;setPlaying(false);setPaused(false);speech.current=null;if(e.error!=='canceled'&&e.error!=='interrupted')setAudioError('No se pudo reproducir. Probá de nuevo o leé la historia.');};
 speech.current=u;
 try{window.speechSynthesis.speak(u);}catch{setAudioError('No se pudo reproducir. Podés leer la historia.');}
}
function toggleAudio(){
 if(!('speechSynthesis' in window)){speak();return;}
 if(playing){if(paused){window.speechSynthesis.resume();setPaused(false);}else{window.speechSynthesis.pause();setPaused(true);}}
 else speak();
}
function openStory(n:number){const target=route.find(s=>s.id===n);if(!target)return;setId(n);go('story');speak(target);}
function openCamera(n:number){setId(n);setCameraRequested(false);setCameraReady(false);setCameraError('');setAuto(false);go('camera');}
function complete(){
 const updated=Array.from(new Set([...visited,id]));setVisited(updated);
 storePreference('colonia-visited',JSON.stringify(updated));
 const i=route.findIndex(s=>s.id===id);
 const next=route.slice(i+1).find(s=>!updated.includes(s.id))??route.find(s=>!updated.includes(s.id));
 if(next){setId(next.id);go('tour');}else go('home');
}
function skipStop(){const i=route.findIndex(s=>s.id===id);const next=route.slice(i+1).find(s=>!visited.includes(s.id))??route.find(s=>s.id!==id&&!visited.includes(s.id));if(next){setId(next.id);setMapOpen(false);window.scrollTo(0,0);}else go('home');}
useEffect(()=>{storePreference('colonia-day',String(day));storePreference('colonia-stop',String(id));},[day,id]);
useEffect(()=>{storePreference('colonia-large',String(large));},[large]);
useEffect(()=>{if(firstRender.current){firstRender.current=false;return;}titleRef.current?.focus({preventScroll:true});},[page,day,tutorialOpen]);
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
 <div className="welcome" style={{textAlign:'center'}}><div className="hero welcome-art" style={{padding:'12px 0 0'}}><svg viewBox="0 0 320 160" aria-hidden="true"><g fill="none" stroke="#28483f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 139Q50 130 82 139T155 139T230 139T313 139M128 130L140 50H180L192 130M135 50H185V42H135ZM145 42V20H175V42M141 20L160 6L180 20M155 130V106H169V130M152 70H168V82H152ZM26 132V91L59 69L92 91V132M23 92H95M45 132V110H59V132M208 132V83L240 60L274 83V132M205 84H278M233 132V108H248V132M281 130V104H310V130"/><path d="M15 148L305 148M35 155L90 155M111 155L175 155M220 155L280 155" opacity=".45"/></g></svg></div><p className="eyebrow">COLONIA A TU RITMO</p></div>
 <section className="utility permission-intro" aria-labelledby="permission-title">
   <h1 id="permission-title" ref={titleRef} tabIndex={-1}>Antes de empezar</h1>
   <p>Para acompañarlos durante el paseo, el celular necesita su permiso para saber dónde están.</p>
   <div className="permission-step"><span className="step-num" aria-hidden="true">1</span><p>Toquen <strong>Activar mi ubicación</strong>.</p></div>
   <div className="permission-step"><span className="step-num" aria-hidden="true">2</span><p>El celular les va a preguntar si permiten el acceso a su ubicación.</p></div>
   <div className="permission-example" aria-label="Ejemplo de aviso del celular, no es un botón real"><span className="muted">Ejemplo del aviso</span><strong>¿Permitir el acceso a tu ubicación?</strong><span className="permission-choice">Permitir mientras se usa la aplicación</span><span className="permission-choice muted-choice">No permitir</span></div>
   <div className="permission-step"><span className="step-num" aria-hidden="true">3</span><p>Elijan <strong>Permitir</strong> o <strong>Mientras se usa la aplicación</strong>. Si aparece la opción de ubicación precisa, déjenla activada.</p></div>
   <p className="permission-reassurance">Esto sirve para mostrarles el camino y avisarles cuando estén cerca de un lugar. La guía no necesita acceder a sus contactos ni mensajes.</p>
   {gpsState==='active'?<><p className="status" role="status">✓ ¡Listo! Su ubicación está activa.</p><button className="primary" onClick={finishTutorial}>Entrar a la aplicación</button></>:<>
    <button className="primary" disabled={gpsState==='locating'} onClick={requestGps}>{gpsState==='locating'?'Buscando su ubicación…':gpsState==='denied'||gpsState==='error'?'Reintentar ubicación':'Activar mi ubicación'}</button>
    {(gpsState==='locating'||gpsState==='denied'||gpsState==='error')&&<p className="muted" role="status">{gps}</p>}
    <PermissionHelp/>
    <button className="secondary" onClick={finishTutorial}>Continuar sin ubicación</button>
   </>}
   <p className="muted">La cámara es opcional. Si deciden usarla, les explicaremos cómo activarla en ese momento.</p>
  </section>
</main>;
return <main className={'guide'+(large?' large':'')}>
 <div className="sr-only" role="status" aria-live="polite">{proximity.announcement}</div>
 <header className="guide-header"><nav aria-label="Navegación principal" className="guide-nav">
  <button className="nav-item" aria-current={page==='home'?'page':undefined} onClick={()=>go('home')}><span aria-hidden="true">⌂</span>Inicio</button>
  <button className="nav-item" aria-current={page==='tour'||page==='camera'||page==='story'?'page':undefined} onClick={()=>go('tour')}><span aria-hidden="true">☷</span>Paseo</button>
  <button className="nav-item" aria-current={page==='places'?'page':undefined} onClick={()=>go('places')}><span aria-hidden="true">▣</span>Auto y hotel</button>
  <button className="nav-item" aria-current={page==='help'?'page':undefined} onClick={()=>go('help')}><span aria-hidden="true">?</span>Ayuda</button>
 </nav></header>
 {page==='home'&&<>
  <div className="welcome"><div className="hero welcome-art" style={{padding:'12px 0 0'}}><svg viewBox="0 0 320 160" aria-hidden="true"><g fill="none" stroke="#28483f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 139Q50 130 82 139T155 139T230 139T313 139M128 130L140 50H180L192 130M135 50H185V42H135ZM145 42V20H175V42M141 20L160 6L180 20M155 130V106H169V130M152 70H168V82H152ZM26 132V91L59 69L92 91V132M23 92H95M45 132V110H59V132M208 132V83L240 60L274 83V132M205 84H278M233 132V108H248V132M281 130V104H310V130"/><path d="M15 148L305 148M35 155L90 155M111 155L175 155M220 155L280 155" opacity=".45"/></g></svg></div><p className="eyebrow">BARRIO HISTÓRICO · URUGUAY</p><h1 ref={titleRef} tabIndex={-1}>Colonia a tu ritmo</h1><p>Un paseo para descubrir, escuchar y disfrutar sin apuro.</p></div>
  <h2>¿Qué día quieren recorrer?</h2>
  {([8,9] as const).map(d=>{const list=stops.filter(s=>s.day===d),done=list.filter(s=>visited.includes(s.id)).length;return <button key={d} className={'day'+(d===9?' blue':'')} onClick={()=>choose(d)}><strong>{d} de diciembre</strong><span>{d===8?'Historia colonial':'Cultura y arquitectura'}</span><small>{done} de {list.length} paradas visitadas{done===list.length?' · Paseo completo':''}</small><span className="day-action">{done===0?'Comenzar paseo':done===list.length?'Volver a recorrer':'Continuar paseo'} →</span></button>;})}
  <section className="utility home-utility"><h2>Antes de salir</h2>{parking.parked?<a className="primary" href={coordinateDirections(parking.parked.lat,parking.parked.lng)} target="_blank" rel="noreferrer">Volver a mi auto</a>:<button className="secondary" onClick={()=>go('places')}>Guardar dónde dejé el auto</button>}<button className="secondary" onClick={()=>go('places')}>Mi auto y mi hotel</button></section>
  <button className="text-size" onClick={()=>setLarge(v=>!v)} aria-pressed={large}>{large?'Usar texto normal':'Aumentar tamaño del texto'}</button>
 </>}
 {page==='tour'&&<>
  <p className="eyebrow">{day} de diciembre · Parada {route.findIndex(s=>s.id===id)+1} de {route.length}</p>
  <div className="progress-row"><progress aria-label="Paradas visitadas" value={completed} max={route.length}/><span>{completed}/{route.length} visitadas</span></div>
  <h1 ref={titleRef} tabIndex={-1}>{stop.name}</h1>
  <div className={'gps-summary'+(near?' arrived':'')}>
   <span role="status">{near?'Estás cerca del monumento':gpsState==='active'?'Ubicación activa':gps}</span>
   {gpsState==='active'&&meters!==null&&!near&&<strong>{Math.round(meters)} m en línea recta (aprox.)</strong>}
   {gpsState==='active'&&livePos&&livePos.accuracy>40&&<small>La ubicación es poco precisa. Confirmá el lugar con la foto.</small>}
  </div>
  {gpsState==='denied'&&<><p className="note">No pudimos acceder a tu ubicación. Podés seguir escuchando las historias.</p><PermissionHelp/></>}
  {(gpsState==='denied'||gpsState==='error'||gpsState==='idle')&&<button className="secondary" onClick={requestGps}>Reintentar ubicación</button>}
  <section className="next-action" aria-label="Qué hacer ahora">
   <p className="next-label">{near?'¿Ya lo encontraste?':'Qué hacer ahora'}</p>
   {near?<><button className="primary hero-action" onClick={()=>openStory(id)}>▶ Escuchar historia</button><a className="secondary" href={directions(stop)} target="_blank" rel="noreferrer">Cómo llegar</a></>:<><a className="primary hero-action" href={directions(stop)} target="_blank" rel="noreferrer">➜ Cómo llegar</a><button className="secondary" onClick={()=>openStory(id)}>▶ Escuchar historia</button></>}
  </section>
  <section className="reference"><h2>Así se ve el lugar</h2><StopPhoto key={stop.id} stop={stop}/><p>Buscá {stop.landmark}.</p>{stop.note&&<p className="note">{stop.note}</p>}<button className="secondary" onClick={()=>openCamera(id)}>Explorar con la cámara (opcional)</button></section>
  {proximity.nearby.some(s=>s.id!==id)&&<aside className="arrival" aria-label="Otras paradas cercanas"><strong>También estás cerca de:</strong>{proximity.nearby.filter(s=>s.id!==id).map(s=><button key={s.id} className="arrival-link" onClick={()=>openStory(s.id)}>{s.name} · Escuchar historia</button>)}</aside>}
  <button className="secondary" aria-expanded={mapOpen} aria-controls={mapOpen?'tour-map-panel':undefined} onClick={()=>setMapOpen(v=>!v)}>{mapOpen?'Ocultar mapa':'Ver mapa del paseo'} <span aria-hidden="true">{mapOpen?'−':'+'}</span></button>
  {mapOpen&&<section id="tour-map-panel"><TourMap stops={route} selected={id} position={livePos} onSelect={n=>{selectStop(n);window.scrollTo(0,0);}} parked={parking.parked}/><p className="muted">Para recibir indicaciones a pie, usá Cómo llegar.</p></section>}
  <h2>Paradas del día</h2>
  <StopCards route={route} selected={id} position={livePos} visited={visited} onSelect={selectStop} onStory={openStory} onCamera={openCamera}/>
  {!dayDone&&<button className="secondary" onClick={skipStop}>Dejar esta parada para después</button>}
  <button className="secondary" onClick={()=>go('home')}>Elegir otro día</button>
 </>}
 {page==='camera'&&<>
  <button className="back-link" onClick={()=>go('tour')}>← Volver al paseo</button>
  <h1 ref={titleRef} tabIndex={-1}>Apuntá hacia {stop.landmark}</h1><p>Detenete en un lugar seguro antes de usar la cámara.</p>
  <button className="primary" onClick={()=>openStory(id)}>▶ Escuchar sin cámara</button>
  {!cameraRequested?<section className="utility permission-intro"><h2>Activar la cámara</h2><p>La cámara sirve para mirar el monumento desde el celular. No hace falta sacar una foto ni grabar nada.</p><p>Tocá el botón de abajo. Cuando el celular pregunte si puede usar la cámara, elegí <strong>Permitir</strong>.</p><div className="permission-example"><span className="muted">Ejemplo del aviso</span><strong>¿Permitir el acceso a la cámara?</strong><span className="permission-choice">Permitir</span></div><button className="primary" onClick={requestCamera}>Activar cámara</button><PermissionHelp kind="camera"/></section>:<>
  <div className="camera"><video ref={video} muted playsInline autoPlay/><div className="frame" aria-hidden="true"/></div>
  <p role="status">{cameraError||(aligned?'Orientación aproximada correcta.':cameraReady?'Cámara activa. Alineá el monumento en el centro.':'Iniciando cámara…')}</p>
  {cameraError&&<><PermissionHelp kind="camera"/><button className="secondary" onClick={requestCamera}>Reintentar cámara</button></>}
  {cameraReady&&<button className="secondary" onClick={enableCompass}>{auto?'Audio al apuntar activado':'Activar audio al apuntar'}</button>}
  </>}
  {auto&&<p className="muted">{heading===null?'No hay datos de brújula; podés escuchar sin cámara.':'La orientación indica una dirección aproximada, no reconoce el monumento.'}</p>}
 </>}
 {page==='story'&&<>
  <button className="back-link" onClick={()=>go('tour')}>← Volver al paseo</button>
  <p className="eyebrow">Historia · Parada {route.findIndex(s=>s.id===id)+1} de {route.length}</p>
  <h1 ref={titleRef} tabIndex={-1}>{stop.name}</h1>
  <div className="audio accessible-player"><p role="status">{playing?(paused?'Audio en pausa':'Escuchando la historia'):'Historia lista para escuchar'}</p>
   <button className="primary hero-action" onClick={toggleAudio}>{playing?(paused?'▶ Continuar audio':'Ⅱ Pausar audio'):'▶ Escuchar historia'}</button>
   <button className="secondary" onClick={()=>speak()}>↻ Repetir desde el inicio</button>
  </div>
  {audioError&&<p role="status" className="note">{audioError}</p>}
  <button className="primary hero-action" onClick={complete}>✓ {remainingAfterCurrent?'Marcar visitada y continuar':'Marcar visitada y terminar'}</button>
  <section className="reference"><StopPhoto key={stop.id} stop={stop}/>{stop.note&&<p className="note">{stop.note}</p>}</section>
  <details className="guide-details"><summary>Leer la historia completa</summary><p className="story">{stop.story}</p><a className="source" href={stop.source} target="_blank" rel="noreferrer">Fuente histórica</a></details>
 </>}
 {page==='places'&&<>
  <button className="back-link" onClick={()=>go(returnPage)}>← Volver {returnPage==='home'?'al inicio':'al paseo'}</button>
  <h1 ref={titleRef} tabIndex={-1}>Auto y hotel</h1>
  <ParkingPanel parking={parking}/>
  <section className="utility"><h2>Tu hotel</h2><p><strong>{hotel.name}</strong><br/>{hotel.address}</p><a className="primary" href={hotelDirections('driving')} target="_blank" rel="noreferrer">Volver al hotel en auto</a><a className="secondary" href={hotelDirections('walking')} target="_blank" rel="noreferrer">Volver al hotel a pie</a><a className="secondary" href="tel:+59845235800">Llamar a recepción</a></section>
  <button className="secondary" aria-expanded={placesMapOpen} onClick={()=>setPlacesMapOpen(v=>!v)}>{placesMapOpen?"Ocultar mapa":"Ver hotel y auto en el mapa"}</button>{placesMapOpen&&<PlacesMap route={route} selected={id} position={livePos} parked={parking.parked} onSelect={n=>{selectStop(n);go('tour');}}/>}
 </>}
 {page==='help'&&<>
  <button className="back-link" onClick={()=>go(returnPage)}>← Volver {returnPage==='home'?'al inicio':'al paseo'}</button>
  <h1 ref={titleRef} tabIndex={-1}>¿Qué necesitás?</h1>
  <a className="primary" href={directions(stop)} target="_blank" rel="noreferrer">Me perdí · llegar a {stop.name}</a>
  {parking.parked?<a className="secondary" href={coordinateDirections(parking.parked.lat,parking.parked.lng)} target="_blank" rel="noreferrer">Volver a mi auto</a>:<button className="secondary" onClick={()=>go('places')}>Guardar dónde dejé el auto</button>}
  <a className="secondary" href={hotelDirections('driving')} target="_blank" rel="noreferrer">Volver a mi hotel</a>
  <a className="secondary" href={helpSearch('cafeterías')} target="_blank" rel="noreferrer">Necesito descansar</a>
  <a className="secondary" href={helpSearch('baños públicos')} target="_blank" rel="noreferrer">Buscar un baño</a>
  <button className="secondary" onClick={()=>setLarge(v=>!v)} aria-pressed={large}>{large?'Usar texto normal':'Aumentar tamaño del texto'}</button>
  <section className="utility"><h2>Permisos del celular</h2><p>Si el celular pregunta por tu ubicación o cámara, podés elegir Permitir para usar estas funciones durante el paseo.</p><button className="secondary" onClick={()=>{setTutorialOpen(true);go('home');}}>Ver de nuevo cómo activar la ubicación</button><button className="secondary" onClick={requestGps}>Reintentar ubicación</button><p className="muted" role="status">{gpsState==='idle'?'Ubicación todavía no solicitada':gps}</p><PermissionHelp/><PermissionHelp kind="camera"/></section>
 </>}
 <footer>Colonia a tu ritmo · Paseo autoguiado</footer>
</main>;
}
function PlacesMap({route,selected,position,parked,onSelect}:{route:Stop[];selected:number;position:Position|null;parked:ReturnType<typeof useParking>['parked'];onSelect:(id:number)=>void}){
 return <TourMap stops={route} selected={selected} position={position} parked={parked} onSelect={onSelect} overview/>;
}
