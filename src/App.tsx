import {useState,useEffect,useRef,useMemo} from 'react';
import {stops} from './stops';
import {distance,directions,bearing,type Position} from './geo';
import TourMap from './Map';
import StopCards,{useProximity,isNearby} from './StopCards';
import {useParking,ParkingPanel,hotel,hotelDirections,coordinateDirections} from './Parking';
type Page='home'|'tour'|'camera'|'story'|'help'|'places';
function loadProgress():number[]{try{const value=JSON.parse(localStorage.getItem('colonia-visited')||'[]');return Array.isArray(value)?value.filter((v:unknown)=>typeof v==='number'&&stops.some(s=>s.id===v)):[];}catch{return [];}}
export default function App(){
const [page,setPage]=useState<Page>('home'),[day,setDay]=useState<8|9>(8),[id,setId]=useState(1),[visited,setVisited]=useState<number[]>(loadProgress),[pos,setPos]=useState<Position|null>(null),[gps,setGps]=useState('Buscando tu ubicación…'),[gpsEnabled,setGpsEnabled]=useState(false),[gpsAttempt,setGpsAttempt]=useState(0),[gpsState,setGpsState]=useState<'idle'|'locating'|'active'|'denied'|'error'>('idle'),[large,setLarge]=useState(false),[playing,setPlaying]=useState(false),[audioError,setAudioError]=useState(''),[cameraError,setCameraError]=useState(''),[cameraReady,setCameraReady]=useState(false),[heading,setHeading]=useState<number|null>(null),[auto,setAuto]=useState(false);
const parking=useParking();
const video=useRef<HTMLVideoElement>(null),speech=useRef<SpeechSynthesisUtterance|null>(null),stream=useRef<MediaStream|null>(null),fired=useRef(false);
const route=useMemo(()=>stops.filter(s=>s.day===day),[day]),stop=stops.find(s=>s.id===id)??route[0];
const meters=pos?distance(pos,stop):null,near=isNearby(pos,stop),angle=pos?bearing(pos,stop):null;
const proximity=useProximity(route,gpsState==='active'?pos:null,visited,page==='tour'||page==='camera'||page==='story');
const aligned=near&&meters!==null&&meters>=8&&heading!==null&&angle!==null&&Math.abs((heading-angle+540)%360-180)<=25;
function haltAudio(){if('speechSynthesis' in window)window.speechSynthesis.cancel();setPlaying(false);}
function requestGps(){setGps('Buscando tu ubicación…');setGpsState('locating');setGpsEnabled(true);setGpsAttempt(v=>v+1);}
function go(next:Page){haltAudio();if(next==='tour'&&!gpsEnabled)requestGps();setPage(next);window.scrollTo(0,0);}
function choose(d:8|9){setDay(d);const list=stops.filter(s=>s.day===d);setId((list.find(s=>!visited.includes(s.id))??list[0]).id);go('tour');}
function speak(){if(!('speechSynthesis' in window)){setAudioError('Tu navegador no tiene lectura por voz. Podés leer la historia abajo.');return;}haltAudio();setAudioError('');const u=new SpeechSynthesisUtterance(stop.story);u.lang='es-UY';u.rate=.87;const voices=window.speechSynthesis.getVoices();const v=voices.find(x=>x.lang.toLowerCase()==='es-uy')??voices.find(x=>x.lang.toLowerCase()==='es-ar')??voices.find(x=>x.lang.toLowerCase().startsWith('es'));if(v)u.voice=v;u.onstart=()=>setPlaying(true);u.onend=()=>setPlaying(false);u.onerror=e=>{setPlaying(false);if(e.error!=='canceled'&&e.error!=='interrupted')setAudioError('No se pudo reproducir. Probá de nuevo o leé la historia.');};speech.current=u;window.speechSynthesis.speak(u);}
function complete(){const updated=Array.from(new Set([...visited,id]));setVisited(updated);try{localStorage.setItem('colonia-visited',JSON.stringify(updated));}catch{}const i=route.findIndex(s=>s.id===id);if(i+1<route.length){setId(route[i+1].id);go('tour');}else go('home');}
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
useEffect(()=>{if(page!=='camera')return;let disposed=false;setCameraReady(false);setCameraError('');setHeading(null);setAuto(false);fired.current=false;
if(!navigator.mediaDevices?.getUserMedia)setCameraError('Cámara no disponible. Podés escuchar sin cámara.');else navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false}).then(s=>{if(disposed){s.getTracks().forEach(t=>t.stop());return;}stream.current=s;if(video.current){video.current.srcObject=s;video.current.play().then(()=>setCameraReady(true)).catch(()=>setCameraError('No se pudo mostrar la cámara.'));}}).catch(()=>setCameraError('No se pudo acceder a la cámara. Escuchá sin cámara.'));
const orient=(e:DeviceOrientationEvent)=>{const compass=(e as DeviceOrientationEvent&{webkitCompassHeading?:number}).webkitCompassHeading;if(typeof compass==='number'&&Number.isFinite(compass))setHeading(compass);else if(e.absolute&&e.alpha!==null)setHeading((360-e.alpha)%360);};
window.addEventListener('deviceorientation',orient);window.addEventListener('deviceorientationabsolute',orient);return()=>{disposed=true;stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;window.removeEventListener('deviceorientation',orient);window.removeEventListener('deviceorientationabsolute',orient);};},[page,id]);
async function enableCompass(){try{const event=window.DeviceOrientationEvent as typeof DeviceOrientationEvent&{requestPermission?:()=>Promise<string>};if(event?.requestPermission&&await event.requestPermission()!=='granted')return;setAuto(true);if(!gpsEnabled||gpsState==='denied'||gpsState==='error')requestGps();}catch{setCameraError('No se pudo activar la brújula. Usá el botón de escuchar.');}}
useEffect(()=>{if(page!=='camera'||!auto||!cameraReady||!aligned||fired.current)return;const timer=window.setTimeout(()=>{fired.current=true;setPage('story');speak();},1200);return()=>clearTimeout(timer);},[page,auto,cameraReady,aligned,id]);
useEffect(()=>()=>{if('speechSynthesis' in window)window.speechSynthesis.cancel();},[]);
const helpSearch=(query:string)=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query+' Barrio Histórico Colonia del Sacramento Uruguay');
return <main className={large?'large':''}>
<div className="sr-only" role="status" aria-live="polite">{proximity.announcement}</div><header><button className="quiet" onClick={()=>go('home')} aria-label="Inicio">⌂ Inicio</button><button className="quiet" onClick={()=>go('places')}>Auto y hotel</button><button className="quiet" onClick={()=>go('help')}>? Ayuda</button></header>
{proximity.nearby.length>0&&<aside className="arrival" aria-label="Paradas cercanas"><strong>📍 Estás cerca de:</strong>{proximity.nearby.map(s=><button key={s.id} className="arrival-link" onClick={()=>{setId(s.id);go('story');}}>{s.name} · Escuchar historia</button>)}</aside>}
{page==='home'&&<><div className="hero"><svg viewBox="0 0 320 160" aria-hidden="true"><g fill="none" stroke="#28483f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 139Q50 130 82 139T155 139T230 139T313 139M128 130L140 50H180L192 130M135 50H185V42H135ZM145 42V20H175V42M141 20L160 6L180 20M155 130V106H169V130M152 70H168V82H152ZM26 132V91L59 69L92 91V132M23 92H95M45 132V110H59V132M208 132V83L240 60L274 83V132M205 84H278M233 132V108H248V132M281 130V104H310V130"/><path d="M15 148L305 148M35 155L90 155M111 155L175 155M220 155L280 155" opacity=".45"/></g></svg><p className="eyebrow">BARRIO HISTÓRICO · URUGUAY</p><h1>Colonia<br/>a tu ritmo</h1><p>Un paseo para descubrir, escuchar y disfrutar sin apuro.</p></div>{parking.parked?<a className="primary" href={coordinateDirections(parking.parked.lat,parking.parked.lng)} target="_blank" rel="noreferrer">➜ Volver a mi auto</a>:<button className="primary" onClick={()=>go('places')}>📷 Guardar dónde dejé el auto</button>}<button className="secondary" onClick={()=>go('places')}>Mi auto y mi hotel</button><h2>Elegí tu día</h2><button className="day" onClick={()=>choose(8)}><strong>8 de diciembre</strong><span>Historia colonial · 6 paradas</span><small>{visited.filter(v=>v<=6).length} de 6 visitadas</small></button><button className="day blue" onClick={()=>choose(9)}><strong>9 de diciembre</strong><span>Cultura y arquitectura · 4 paradas</span><small>{visited.filter(v=>v>=7).length} de 4 visitadas</small></button><p className="muted">Caminá a tu ritmo. Todas las historias pueden escucharse sin usar la cámara.</p></>}
{page==='tour'&&<><p className="eyebrow">{day} de diciembre · {route.findIndex(s=>s.id===id)+1} de {route.length}</p><h1>{stop.name}</h1><p className="status" role="status" aria-live="polite">{near?'Ubicación activa · Estás cerca de esta parada.':gpsState==='active'&&meters!==null?('Ubicación activa · A '+Math.round(meters)+' m en línea recta (aprox.)'):gps}</p>{gpsState==='denied'&&<p className="note">Permití la ubicación para este sitio desde los ajustes del navegador y tocá Reintentar ubicación.</p>}{(gpsState==='denied'||gpsState==='error'||gpsState==='idle')&&<button className="primary" onClick={requestGps}>📍 {gpsState==='idle'?'Activar mi ubicación':'Reintentar ubicación'}</button>}<TourMap stops={route} selected={id} position={pos} onSelect={setId} parked={parking.parked}/><p className="muted">Mapa de puntos. El botón Cómo llegar abre una ruta peatonal.</p>{stop.note&&<p className="note">{stop.note}</p>}<a className="primary" href={directions(stop)} target="_blank" rel="noreferrer">➜ Cómo llegar</a><button className="primary" onClick={()=>go('story')}>▶ Escuchar historia</button><button className="secondary" onClick={()=>go('camera')}>Usar la cámara</button><h2>Paradas del día</h2><StopCards route={route} selected={id} position={gpsState==='active'?pos:null} visited={visited} onSelect={setId} onStory={n=>{setId(n);go('story');}} onCamera={n=>{setId(n);go('camera');}}/></>}
{page==='camera'&&<><h1>Apuntá hacia {stop.landmark}</h1><p>Detenete en un lugar seguro antes de usar la cámara.</p><div className="camera"><video ref={video} muted playsInline autoPlay/><div className="frame" aria-hidden="true"/></div><p role="status">{cameraError||(aligned?'Orientación aproximada correcta.':cameraReady?'Cámara activa. Alineá el monumento en el centro.':'Iniciando cámara…')}</p><button className="secondary" onClick={enableCompass}>{auto?'Brújula solicitada':'Activar audio por orientación'}</button>{auto&&<p className="muted">{heading===null?'Brújula sin datos; usá la opción manual.':'La orientación aproxima la dirección, no identifica el monumento.'}</p>}<button className="primary" onClick={()=>{setPage('story');speak();}}>▶ Escuchar ahora</button><button className="secondary" onClick={()=>go('tour')}>Volver al mapa</button></>}
{page==='story'&&<><p className="eyebrow">Historia · parada {id}</p><h1>{stop.name}</h1><div className="audio"><button className="primary play" onClick={playing?haltAudio:speak}>{playing?'■ Detener audio':'▶ Reproducir historia'}</button><button className="secondary" onClick={speak}>↻ Repetir desde el inicio</button></div>{audioError&&<p role="status">{audioError}</p>}<h2>La historia</h2><p className="story">{stop.story}</p>{stop.note&&<p className="note">{stop.note}</p>}<a className="source" href={stop.source} target="_blank" rel="noreferrer">Fuente histórica</a><button className="primary" onClick={complete}>✓ {route[route.length-1].id===id?'Terminar el día':'Siguiente parada'}</button><button className="secondary" onClick={()=>go('tour')}>Volver al mapa</button></>}
{page==='places'&&<><h1>Auto y hotel</h1><ParkingPanel parking={parking}/><section className="utility"><h2>Tu hotel</h2><p><strong>{hotel.name}</strong><br/>{hotel.address}</p><a className="primary" href={hotelDirections('driving')} target="_blank" rel="noreferrer">Ir al hotel en auto</a><a className="secondary" href={hotelDirections('walking')} target="_blank" rel="noreferrer">Ir al hotel a pie</a><a className="secondary" href="tel:+59845235800">Llamar a recepción</a></section><TourMap stops={route} selected={id} position={pos} parked={parking.parked} onSelect={n=>{setId(n);go('tour');}} overview/><p className="muted">El hotel y el auto tienen marcadores propios. No forman parte de las diez paradas.</p><button className="secondary" onClick={()=>go('tour')}>Volver al recorrido</button></>}
{page==='help'&&<><h1>¿Qué necesitás?</h1><button className="primary" onClick={()=>go('places')}>{parking.parked?'Encontrar mi auto / hotel':'Guardar dónde dejé el auto'}</button><a className="secondary" href={helpSearch('cafeterías')} target="_blank" rel="noreferrer">Descansar / cafeterías</a><a className="secondary" href={helpSearch('baños públicos')} target="_blank" rel="noreferrer">Buscar un baño</a><button className="secondary" onClick={()=>setLarge(v=>!v)}>{large?'Texto normal':'Aumentar texto'}</button><a className="secondary" href={directions(stop)} target="_blank" rel="noreferrer">Me perdí · cómo llegar</a><button className="primary" onClick={()=>go('tour')}>Volver al recorrido</button></>}
<footer>Colonia a tu ritmo · Paseo autoguiado</footer></main>;}
