import {useState,useEffect,useRef} from 'react';
import {distance,directions,type Position} from './geo';
import type {Stop} from './stops';
const photos=[
  {
    "id": 1,
    "file": "Porton de campo.jpg",
    "author": "Danielote26",
    "license": "by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Porton_de_campo.jpg",
    "url": "https://commons.wikimedia.org/wiki/Special:FilePath/Porton_de_campo.jpg?width=800"
  },
  {
    "id": 2,
    "file": "Colonia-BastionSanMiguel.jpg",
    "author": "Heretiq",
    "license": "by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Colonia-BastionSanMiguel.jpg",
    "url": "https://commons.wikimedia.org/wiki/Special:FilePath/Colonia-BastionSanMiguel.jpg?width=800"
  },
  {
    "id": 3,
    "file": "Colonia-CalleDeLosSuspiros.jpg",
    "author": "Heretiq",
    "license": "by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Colonia-CalleDeLosSuspiros.jpg",
    "url": "https://commons.wikimedia.org/wiki/Special:FilePath/Colonia-CalleDeLosSuspiros.jpg?width=800"
  },
  {
    "id": 4,
    "file": "Plaza Mayor Colonia del Sacramento.JPG",
    "author": "Helge Høifødt",
    "license": "by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Plaza_Mayor_Colonia_del_Sacramento.JPG",
    "url": "https://commons.wikimedia.org/wiki/Special:FilePath/Plaza_Mayor_Colonia_del_Sacramento.JPG?width=800"
  },
  {
    "id": 5,
    "file": "Faro Colonia de Sacramento.jpg",
    "author": "Carlos E. Gonzalez",
    "license": "by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Faro_Colonia_de_Sacramento.jpg",
    "url": "https://commons.wikimedia.org/wiki/Special:FilePath/Faro_Colonia_de_Sacramento.jpg?width=800"
  },
  {
    "id": 6,
    "file": "Bastión de San Pedro de Alcántara-1.jpg",
    "author": "Fadesga",
    "license": "by-sa/4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Basti%C3%B3n_de_San_Pedro_de_Alc%C3%A1ntara-1.jpg",
    "url": "https://commons.wikimedia.org/wiki/Special:FilePath/Basti%C3%B3n_de_San_Pedro_de_Alc%C3%A1ntara-1.jpg?width=800"
  },
  {
    "id": 7,
    "file": "Plaza de Armas Colonia del Sacramento.JPG",
    "author": "Helge Høifødt",
    "license": "by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Plaza_de_Armas_Colonia_del_Sacramento.JPG",
    "url": "https://commons.wikimedia.org/wiki/Special:FilePath/Plaza_de_Armas_Colonia_del_Sacramento.JPG?width=800"
  },
  {
    "id": 8,
    "file": "Colonia del Sacramento - Basílica del Santísimo Sacramento.jpg",
    "author": "P. Hughes",
    "license": "by/4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Colonia_del_Sacramento_-_Bas%C3%ADlica_del_Sant%C3%ADsimo_Sacramento.jpg",
    "url": "https://commons.wikimedia.org/wiki/Special:FilePath/Colonia_del_Sacramento_-_Bas%C3%ADlica_del_Sant%C3%ADsimo_Sacramento.jpg?width=800"
  },
  {
    "id": 9,
    "file": "Museo Portugués.jpg",
    "author": "Nicolas Barriola",
    "license": "by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Museo_Portugu%C3%A9s.jpg",
    "url": "https://commons.wikimedia.org/wiki/Special:FilePath/Museo_Portugu%C3%A9s.jpg?width=800"
  },
  {
    "id": 10,
    "file": "Museo Rebuffo Colonia.jpg",
    "author": "Fernando Martello",
    "license": "by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Museo_Rebuffo_Colonia.jpg",
    "url": "https://commons.wikimedia.org/wiki/Special:FilePath/Museo_Rebuffo_Colonia.jpg?width=800"
  }
];
const RADIUS=50;
export function isNearby(pos:Position|null,stop:Stop){return !!pos&&Number.isFinite(pos.accuracy)&&pos.accuracy<=40&&distance(pos,stop)<RADIUS;}
export function useProximity(route:Stop[],position:Position|null,visited:number[],enabled:boolean){
 const notified=useRef(new Set<number>());
 const [announcement,setAnnouncement]=useState('');
 const [visible,setVisible]=useState(()=>document.visibilityState==='visible');
 useEffect(()=>{const update=()=>setVisible(document.visibilityState==='visible');document.addEventListener('visibilitychange',update);return()=>document.removeEventListener('visibilitychange',update);},[]);
 const nearby=enabled&&position?route.filter(s=>!visited.includes(s.id)&&isNearby(position,s)).sort((a,b)=>distance(position,a)-distance(position,b)):[];
 useEffect(()=>{
  if(!enabled||!visible||!position)return;
  const fresh=route.filter(s=>!visited.includes(s.id)&&isNearby(position,s)&&!notified.current.has(s.id)).sort((a,b)=>distance(position,a)-distance(position,b));
  if(!fresh.length)return;
  fresh.forEach(s=>notified.current.add(s.id));
  setAnnouncement(fresh.map(s=>s.name).join(' y ')+': estás a menos de 50 metros aproximadamente.');
  if(typeof navigator.vibrate==='function'){try{navigator.vibrate([220,120,220]);}catch{/* Aviso visual disponible siempre. */}}
 },[route,position,visited,enabled,visible]);
 return {nearby,announcement};
}
export function StopPhoto({stop}:{stop:Stop}){
 const photo=photos.find(p=>p.id===stop.id);
 const [failed,setFailed]=useState(false);
 if(!photo)return null;
 return <figure className="stop-photo">
 {failed?<p className="note">No se pudo cargar la fotografía. <a href={photo.source} target="_blank" rel="noreferrer">Ver foto original</a></p>:<img src={photo.url} alt={stop.name+': '+stop.landmark} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>}
 <figcaption>Foto: <a href={photo.source} target="_blank" rel="noreferrer">{photo.author} / Wikimedia Commons</a> · <a href={'https://creativecommons.org/licenses/'+photo.license+'/'} target="_blank" rel="noreferrer">{'CC '+photo.license.toUpperCase().replace('/',' ')}</a></figcaption>
 </figure>;
}
export default function StopCards({route,selected,position,visited,onSelect,onStory,onCamera}:{route:Stop[];selected:number;position:Position|null;visited:number[];onSelect:(id:number)=>void;onStory:(id:number)=>void;onCamera:(id:number)=>void}){
 const [expanded,setExpanded]=useState<number|null>(null);
 return <ol className="stop-cards">{route.map(s=>{
 const open=expanded===s.id,done=visited.includes(s.id),close=isNearby(position,s);
 const meters=position?distance(position,s):null;
 return <li key={s.id} className={'stop-card'+(selected===s.id?' selected':'')+(close&&!done?' nearby':'')}>
 <button className="stop-toggle" aria-expanded={open} aria-controls={open?'stop-details-'+s.id:undefined} onClick={()=>{setExpanded(open?null:s.id);if(!open)onSelect(s.id);}}>
 <span className="stop-number" aria-label={done?'Visitada':'Parada '+s.id}>{done?'✓':s.id}</span>
 <span className="stop-heading"><strong>{s.name}</strong><small>{done?'Visitada':close?'Estás cerca · menos de 50 m':meters!==null?'A '+Math.round(meters)+' m en línea recta':'Ver foto y detalles'}</small></span><span aria-hidden="true" className="stop-chevron">{open?'−':'+'}</span>
 </button>
 {open&&<div id={'stop-details-'+s.id} className="stop-details"><StopPhoto stop={s}/><p><strong>Buscá:</strong> {s.landmark}.</p>{s.note&&<p className="note">{s.note}</p>}<a className="primary" href={directions(s)} target="_blank" rel="noreferrer">➜ Cómo llegar</a><button className="secondary" onClick={()=>onStory(s.id)}>▶ Escuchar historia</button><button className="secondary" onClick={()=>onCamera(s.id)}>Explorar con la cámara (opcional)</button></div>}
 </li>;
 })}</ol>;
}
