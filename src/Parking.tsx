import {useState,useRef} from 'react';
export const hotel={name:'Dazzler by Wyndham Colonia',address:'Av. Rambla de las Américas 1530, Colonia del Sacramento',lat:-34.44828,lng:-57.852};
export type ParkedCar={lat:number;lng:number;accuracy:number;savedAt:number;note:string};
const KEY='colonia-parked-car-v1';
export function coordinateDirections(lat:number,lng:number,mode:'walking'|'driving'='walking'){return 'https://www.google.com/maps/dir/?api=1&travelmode='+mode+'&destination='+encodeURIComponent(lat+','+lng);}
export function hotelDirections(mode:'walking'|'driving'){return coordinateDirections(hotel.lat,hotel.lng,mode);}
function readParking():ParkedCar|null{try{const p=JSON.parse(localStorage.getItem(KEY)||'null');if(!p||!Number.isFinite(p.lat)||Math.abs(p.lat)>90||!Number.isFinite(p.lng)||Math.abs(p.lng)>180||!Number.isFinite(p.accuracy)||p.accuracy<0||!Number.isFinite(p.savedAt)||typeof p.note!=='string')return null;return p;}catch{return null;}}
export function useParking(){
 const [parked,setParked]=useState<ParkedCar|null>(readParking),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[note,setNote]=useState(()=>readParking()?.note??'');
 const pending=useRef(false);
 function save(){
  if(pending.current)return;
  if(parked&&!window.confirm('¿Querés reemplazar la ubicación anterior del auto?'))return;
  if(!navigator.geolocation){setMessage('Este navegador no permite obtener la ubicación.');return;}
  pending.current=true;setBusy(true);setMessage('Buscando tu ubicación. Quedate junto al auto.');
  const savedNote=note.trim().slice(0,200);
  navigator.geolocation.getCurrentPosition(p=>{
   pending.current=false;setBusy(false);
   if(p.coords.accuracy>50){setMessage('El GPS tiene una precisión de '+Math.round(p.coords.accuracy)+' metros. No guardamos una ubicación tan imprecisa. Salí a un lugar abierto junto al auto y volvé a intentar.');return;}
   const value={lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy,savedAt:p.timestamp,note:savedNote};
   try{localStorage.setItem(KEY,JSON.stringify(value));setParked(value);setMessage('¡Listo! Guardamos dónde dejaste el auto.');}catch{setMessage('No se pudo guardar en el navegador. La ubicación anterior no se modificó.');}
  },e=>{pending.current=false;setBusy(false);setMessage(e.code===1?'Permitir la ubicación en el navegador para guardar el auto.':'No se pudo obtener la ubicación. Intentá nuevamente al aire libre.');},{enableHighAccuracy:true,maximumAge:0,timeout:25000});
 }
 function remove(){if(pending.current||!parked||!window.confirm('¿Querés borrar la ubicación guardada del auto?'))return;try{localStorage.removeItem(KEY);setParked(null);setNote('');setMessage('Ubicación del auto eliminada.');}catch{setMessage('No se pudo borrar la ubicación.');}}
 function saveNote(){if(!parked||pending.current)return;const value={...parked,note:note.trim().slice(0,200)};try{localStorage.setItem(KEY,JSON.stringify(value));setParked(value);setMessage('Referencia guardada.');}catch{setMessage('No se pudo guardar la referencia.');}}
 return {parked,busy,message,note,setNote,save,remove,saveNote};
}
export function ParkingPanel({parking:p}:{parking:ReturnType<typeof useParking>}){
 return <section className="utility"><h2>¿Dónde dejé el auto?</h2>{p.parked?<><p className="status">Ubicación guardada</p><p>Guardado: {new Date(p.parked.savedAt).toLocaleString('es-UY',{dateStyle:'short',timeStyle:'short'})}<br/>Precisión GPS: ±{Math.ceil(p.parked.accuracy)} m</p>{p.parked.note&&<p><strong>Referencia:</strong> {p.parked.note}</p>}<a className="primary" href={coordinateDirections(p.parked.lat,p.parked.lng)} target="_blank" rel="noreferrer">Volver a mi auto a pie</a></>:<p>Cuando estaciones, guardá tu ubicación antes de empezar a caminar.</p>}
 <label className="parking-label" htmlFor="parking-note">Referencia opcional (calle, local, piso)</label><input id="parking-note" className="parking-input" value={p.note} maxLength={200} disabled={p.busy} onChange={e=>p.setNote(e.target.value)} placeholder="Ej.: frente a una farmacia"/>
 <button className={p.parked?'secondary':'primary'} disabled={p.busy} onClick={p.save}>{p.busy?'Buscando GPS…':p.parked?'Guardar nueva ubicación del auto':'Guardar dónde dejé el auto'}</button>{p.parked&&<><button className="secondary" disabled={p.busy} onClick={p.saveNote}>Guardar referencia</button><button className="secondary" disabled={p.busy} onClick={p.remove}>Borrar ubicación del auto</button></>}
 <p role="status" aria-live="polite">{p.message}</p><p className="muted">Solo se guarda en este celular y navegador. Para volver a pie se abre Google Maps, que necesita conexión. Si estacionan bajo techo, guardá también una referencia.</p></section>;
}
