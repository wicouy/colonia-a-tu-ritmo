import {useEffect,useRef,useState} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type {Stop} from './stops';
import type {Position} from './geo';
import {hotel,type ParkedCar} from './Parking';
export default function TourMap({stops,position,selected,onSelect,parked=null,overview=false}:{stops:Stop[];position:Position|null;selected:number;onSelect:(id:number)=>void;parked?:ParkedCar|null;overview?:boolean}){
const el=useRef<HTMLDivElement>(null), map=useRef<L.Map|null>(null), markers=useRef<L.LayerGroup|null>(null), user=useRef<L.LayerGroup|null>(null), callback=useRef(onSelect);
callback.current=onSelect;
const [showAll,setShowAll]=useState(overview);
const extras=useRef<L.LayerGroup|null>(null);
useEffect(()=>{if(!el.current)return;const m=L.map(el.current,{scrollWheelZoom:false}).setView([-34.4723,-57.8515],17);map.current=m;L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(m);markers.current=L.layerGroup().addTo(m);user.current=L.layerGroup().addTo(m);extras.current=L.layerGroup().addTo(m);return()=>{m.remove();map.current=null;};},[]);
useEffect(()=>{if(!map.current||!markers.current)return;const layer=markers.current;layer.clearLayers();stops.forEach((s,i)=>{L.marker([s.lat,s.lng],{icon:L.divIcon({className:'pin',html:'<span class="'+(s.id===selected?'active':'')+'">'+(i+1)+'</span>',iconSize:[36,36],iconAnchor:[18,18]}),title:s.name,alt:s.name}).on('click',()=>callback.current(s.id)).addTo(layer);}); },[stops,selected]);
useEffect(()=>{if(!extras.current)return;extras.current.clearLayers();
L.marker([hotel.lat,hotel.lng],{icon:L.divIcon({className:'pin utility-pin',html:'<span class="hotel-pin">H</span>',iconSize:[36,36],iconAnchor:[18,18]}),title:'Tu hotel',alt:'Hotel Dazzler'}).bindPopup('Hotel Dazzler · Rambla de las Américas 1530').addTo(extras.current);
if(parked){L.circle([parked.lat,parked.lng],{radius:parked.accuracy,color:'#8b4b1d',weight:1,fillOpacity:.08}).addTo(extras.current);L.marker([parked.lat,parked.lng],{icon:L.divIcon({className:'pin utility-pin',html:'<span class="car-pin">P</span>',iconSize:[36,36],iconAnchor:[18,18]}),title:'Mi auto',alt:'Auto estacionado'}).bindPopup('Tu auto estacionado').addTo(extras.current);}
},[parked]);
useEffect(()=>{if(!map.current||!stops.length)return;const points:L.LatLngTuple[]=stops.map(s=>[s.lat,s.lng]);if(showAll){points.push([hotel.lat,hotel.lng]);if(parked)points.push([parked.lat,parked.lng]);}map.current.fitBounds(L.latLngBounds(points),{padding:[35,35],maxZoom:18});},[stops,showAll,parked]);
useEffect(()=>{if(!user.current)return;user.current.clearLayers();if(position){L.circle([position.lat,position.lng],{radius:position.accuracy,color:'#1763a0',weight:1,fillOpacity:.08}).addTo(user.current);L.circleMarker([position.lat,position.lng],{radius:8,color:'white',weight:3,fillColor:'#1763a0',fillOpacity:1}).bindTooltip('Estás aquí').addTo(user.current);}},[position]);
return <><div ref={el} className="map" aria-label="Mapa de las paradas, el hotel y el auto guardado"/>{!overview&&<button className="secondary" onClick={()=>setShowAll(v=>!v)}>{showAll?"Acercar al casco histórico":"Mostrar hotel y auto"}</button>}<p className="muted map-legend">H: Hotel · {parked?'P: Auto · ':''}Números: paradas · Punto azul: tu ubicación</p></>;}

export function LocationMap({position}:{position:Position}){
 const el=useRef<HTMLDivElement>(null),map=useRef<L.Map|null>(null),marker=useRef<L.CircleMarker|null>(null),accuracy=useRef<L.Circle|null>(null),initial=useRef(position);
 useEffect(()=>{
  if(!el.current)return;
  const p=initial.current,center:L.LatLngTuple=[p.lat,p.lng];
  const m=L.map(el.current,{scrollWheelZoom:false}).setView(center,17);map.current=m;
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(m);
  accuracy.current=L.circle(center,{radius:p.accuracy,color:'#1763a0',weight:1,fillOpacity:.08}).addTo(m);
  marker.current=L.circleMarker(center,{radius:10,color:'white',weight:3,fillColor:'#1763a0',fillOpacity:1}).bindTooltip('Estás aquí',{permanent:true,direction:'top'}).addTo(m);
  return()=>{m.remove();map.current=null;marker.current=null;accuracy.current=null;};
 },[]);
 useEffect(()=>{
  const center:L.LatLngTuple=[position.lat,position.lng];
  marker.current?.setLatLng(center);accuracy.current?.setLatLng(center).setRadius(position.accuracy);
 },[position]);
 return <><div ref={el} className="map" aria-label="Mapa de tu ubicación actual"/><button className="secondary" onClick={()=>map.current?.setView([position.lat,position.lng],17)}>Centrar en mi ubicación</button></>;
}
