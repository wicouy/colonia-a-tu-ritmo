import {useState,useRef} from 'react';
import ConfirmButton from './Confirm';
export const hotel={name:'Dazzler by Wyndham Colonia',address:'Av. Rambla de las Américas 1530, Colonia del Sacramento',lat:-34.44828,lng:-57.852};
export type ParkedCar={lat:number;lng:number;accuracy:number;savedAt:number;note:string;photo?:string;address?:string;place?:string};
const KEY='colonia-parked-car-v1';
export function coordinateDirections(lat:number,lng:number,mode:'walking'|'driving'='walking'){return 'https://www.google.com/maps/dir/?api=1&travelmode='+mode+'&destination='+encodeURIComponent(lat+','+lng);}
export function hotelDirections(mode:'walking'|'driving'){return coordinateDirections(hotel.lat,hotel.lng,mode);}
function readParking():ParkedCar|null{
 try{
  const p=JSON.parse(localStorage.getItem(KEY)||'null');
  if(!p||!Number.isFinite(p.lat)||Math.abs(p.lat)>90||!Number.isFinite(p.lng)||Math.abs(p.lng)>180||!Number.isFinite(p.accuracy)||p.accuracy<0||!Number.isFinite(p.savedAt)||typeof p.note!=='string')return null;
  if(typeof p.photo!=='string'||!p.photo.startsWith('data:image/jpeg;base64,')||p.photo.length>400000)delete p.photo;
  if(typeof p.address!=='string')delete p.address;
  if(typeof p.place!=='string')delete p.place;
  return p;
 }catch{return null;}
}
async function compressPhoto(file:File):Promise<string>{
 if(file.size>35*1024*1024)throw new Error('Foto demasiado grande');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();
  await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error('Imagen incompatible'));img.src=url;});
  if(!img.naturalWidth||!img.naturalHeight)throw new Error('Imagen vacía');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('No se puede procesar la imagen');
  for(const size of [1000,760,520,360]){
   const scale=Math.min(1,size/Math.max(img.naturalWidth,img.naturalHeight));
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
   canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const data=canvas.toDataURL('image/jpeg',.72);
   if(data.startsWith('data:image/jpeg;base64,')&&data.length<=400000)return data;
  }
  throw new Error('No se pudo comprimir la foto');
 }finally{URL.revokeObjectURL(url);}
}
async function lookupAddress(lat:number,lng:number):Promise<{address?:string;place?:string}>{
 const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),6000);
 try{
  const url=new URL('https://photon.komoot.io/reverse');
  url.search=new URLSearchParams({lat:lat.toFixed(5),lon:lng.toFixed(5),limit:'1',lang:'es'}).toString();
  const r=await fetch(url,{signal:controller.signal,cache:'no-store',credentials:'omit'});
  if(!r.ok)return {};
  const data=await r.json();
  const p=data?.features?.[0]?.properties;
  if(!p)return {};
  const clean=(v:unknown)=>typeof v==='string'?v.trim().slice(0,200):'';
  const street=[clean(p.street),clean(p.housenumber)].filter(Boolean).join(' ');
  const name=clean(p.name),city=clean(p.city)||clean(p.town)||clean(p.village),district=clean(p.district);
  const address=[street||name,city||district].filter(Boolean).join(', ');
  const place=name&&name!==street&&name!==city?name:district;
  return {address:address||undefined,place:place||undefined};
 }catch{return {};}finally{window.clearTimeout(timer);}
}
function currentPosition():Promise<GeolocationPosition>{
 return new Promise((resolve,reject)=>{
  if(!navigator.geolocation){reject(new Error('GPS no disponible'));return;}
  navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,maximumAge:0,timeout:25000});
 });
}
export function useParking(){
 const [parked,setParked]=useState<ParkedCar|null>(readParking),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[note,setNote]=useState(()=>readParking()?.note??'');
 const pending=useRef(false),retryPhoto=useRef<File|null>(null);
 function persist(value:ParkedCar){try{localStorage.setItem(KEY,JSON.stringify(value));setParked(value);return true;}catch{return false;}}
 function begin(message:string){pending.current=true;setBusy(true);setMessage(message);}
 function finish(){pending.current=false;setBusy(false);}
 async function save(file?:File){
  if(pending.current)return;
  if(file)retryPhoto.current=file;else retryPhoto.current=null;
  begin('Buscando tu ubicación. Quedate junto al auto.');
  try{
   const p=await currentPosition();
   if(!Number.isFinite(p.coords.accuracy)||p.coords.accuracy>50){setMessage('El GPS no tiene suficiente precisión. Quedate junto al auto y volvé a intentar.');return;}
   const value:ParkedCar={lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy,savedAt:p.timestamp,note:''};
   if(!persist(value)){setMessage('No se pudo guardar la ubicación. Conservamos los datos anteriores.');return;}
   setNote('');retryPhoto.current=null;
   setMessage('✓ Ubicación guardada. Buscando la dirección'+(file?' y guardando la foto':'')+'…');
   const [address,photo]=await Promise.all([lookupAddress(value.lat,value.lng),file?compressPhoto(file).catch(()=>undefined):Promise.resolve(undefined)]);
   const enriched:ParkedCar={...value,...address,...(photo?{photo}:{})};
   let issues:string[]=[];
   if(!address.address)issues.push('No se encontró la dirección; el GPS quedó guardado.');
   if(file&&!photo)issues.push('No se pudo procesar la foto. Podés agregarla de nuevo.');
   if((address.address||photo||address.place)&&!persist(enriched)){
    issues=['No se pudieron guardar los detalles adicionales. El GPS quedó guardado.'];
   }
   setMessage('¡Listo! Tu auto quedó marcado.'+(issues.length?' '+issues.join(' '):''));
  }catch(e){const code=(e as {code?:number})?.code;setMessage(code===1?'Permití el acceso al GPS para guardar el auto.':'No se pudo obtener la ubicación. Volvé a intentar junto al auto.');}
  finally{finish();}
 }
 function retry(){void save(retryPhoto.current??undefined);}
 function remove(){if(pending.current||!parked)return;try{localStorage.removeItem(KEY);setParked(null);setNote('');retryPhoto.current=null;setMessage('Ubicación del auto eliminada.');}catch{setMessage('No se pudo borrar la ubicación.');}}
 function saveNote(){if(!parked||pending.current)return;const value={...parked,note:note.trim().slice(0,200)};if(persist(value)){setNote(value.note);setMessage('Referencia guardada.');}else setMessage('No se pudo guardar la referencia.');}
 async function savePhoto(file:File){if(!parked||pending.current)return;begin('Guardando foto…');try{const photo=await compressPhoto(file);setMessage(persist({...parked,photo})?'Foto guardada.':'No se pudo guardar la foto. Conservamos el GPS.');}catch{setMessage('No se pudo procesar la foto. Probá otra imagen.');}finally{finish();}}
 function removePhoto(){if(!parked||pending.current||!parked.photo)return;const value={...parked};delete value.photo;setMessage(persist(value)?'Foto eliminada.':'No se pudo borrar la foto.');}
 async function retryAddress(){if(!parked||pending.current)return;begin('Buscando la dirección…');try{const details=await lookupAddress(parked.lat,parked.lng);if(!details.address){setMessage('No encontramos una dirección. Tu GPS sigue guardado.');return;}setMessage(persist({...parked,...details})?'Dirección encontrada.':'No se pudo guardar la dirección.');}finally{finish();}}
 return {parked,busy,message,note,setNote,save,retry,hasRetryPhoto:!!retryPhoto.current,remove,saveNote,savePhoto,removePhoto,retryAddress};
}
export function ParkingPanel({parking:p}:{parking:ReturnType<typeof useParking>}){
 const newPhoto=useRef<HTMLInputElement>(null),extraPhoto=useRef<HTMLInputElement>(null);
 return <section className="utility parking-panel"><h2>¿Dónde dejé el auto?</h2>
 <input ref={newPhoto} type="file" accept="image/*" capture="environment" hidden disabled={p.busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void p.save(file);}}/>
 {!p.parked?<><p>Sacale una foto al auto. Quedate junto a él hasta que aparezca la confirmación.</p>
 <button className="primary" disabled={p.busy} onClick={()=>newPhoto.current?.click()}>{p.busy?'Guardando…':'📷 Sacarle una foto al auto'}</button>
 {p.hasRetryPhoto&&<button className="secondary" disabled={p.busy} onClick={p.retry}>Reintentar con la foto</button>}
 <button className="secondary" disabled={p.busy} onClick={()=>void p.save()}>📍 Guardar sin foto</button>
 </>:<>
 <p className="status">✓ Tu auto está marcado</p><a className="primary" href={coordinateDirections(p.parked.lat,p.parked.lng)} target="_blank" rel="noreferrer">➜ Volver a mi auto</a>
 {p.parked.photo&&<img className="parking-photo" src={p.parked.photo} alt="Foto del lugar donde estacionaste"/>}
 {p.parked.address?<p><strong>Dirección aproximada:</strong><br/>{p.parked.address}</p>:<p className="muted">{p.busy?'Buscando los detalles del lugar…':'GPS guardado. Dirección no disponible.'}</p>}
 {p.parked.place&&p.parked.place!==p.parked.address&&<p><strong>Lugar cercano:</strong> {p.parked.place}</p>}
 {p.parked.note&&<p><strong>Referencia:</strong> {p.parked.note}</p>}
 <details className="parking-options"><summary>Datos del estacionamiento</summary><p className="muted">Guardado: {new Date(p.parked.savedAt).toLocaleString('es-UY',{dateStyle:'short',timeStyle:'short'})} · Precisión GPS: ±{Math.ceil(p.parked.accuracy)} m</p></details>
 <details className="parking-options"><summary>Agregar detalles (opcional)</summary>
 <label className="parking-label" htmlFor="parking-note">Referencia del lugar</label>
 <input id="parking-note" className="parking-input" value={p.note} maxLength={200} disabled={p.busy} onChange={e=>p.setNote(e.target.value)} placeholder="Ej.: frente a una farmacia"/>
 <button className="secondary" disabled={p.busy||p.note.trim()===p.parked.note} onClick={p.saveNote}>Guardar referencia</button>
 <input ref={extraPhoto} type="file" accept="image/*" capture="environment" hidden disabled={p.busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void p.savePhoto(file);}}/>
 <button className="secondary" disabled={p.busy} onClick={()=>extraPhoto.current?.click()}>{p.parked.photo?'Cambiar foto':'📷 Agregar foto'}</button>
 {p.parked.photo&&<button className="secondary" disabled={p.busy} onClick={p.removePhoto}>Quitar foto</button>}
 {!p.parked.address&&<button className="secondary" disabled={p.busy} onClick={()=>void p.retryAddress()}>Buscar dirección</button>}
 </details>
 <details className="parking-options"><summary>Cambiar o borrar estacionamiento</summary>
 <ConfirmButton disabled={p.busy} question="¿Guardar un auto nuevo? Se borra el estacionamiento anterior." yes="Sí, sacar la foto" onConfirm={()=>newPhoto.current?.click()}>Nuevo estacionamiento con foto</ConfirmButton>
 {p.hasRetryPhoto&&<button className="secondary" disabled={p.busy} onClick={p.retry}>Reintentar con la foto</button>}
 <ConfirmButton disabled={p.busy} question="¿Guardar un auto nuevo aquí? Se borra el estacionamiento anterior." yes="Sí, guardar aquí" onConfirm={()=>void p.save()}>Nuevo estacionamiento sin foto</ConfirmButton>
 <ConfirmButton disabled={p.busy} question="¿Borrar la ubicación, la referencia y la foto del auto?" yes="Sí, borrar" onConfirm={p.remove}>Borrar ubicación del auto</ConfirmButton>
 </details></>}
 <p role="status" aria-live="polite" className={p.message&&/no se pudo|no encontramos|no tiene|permití/i.test(p.message)?'note':undefined}>{p.message}</p>
 <details className="parking-options"><summary>Privacidad</summary><p>La foto y la referencia quedan en este celular. Para buscar la dirección se envían las coordenadas a Photon (OpenStreetMap), no la foto. Para volver se abre Google Maps.</p></details></section>;
}
