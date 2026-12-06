import {useEffect,useRef} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type {Stop} from './stops';
import type {Position} from './geo';
export default function TourMap({stops,position,selected,onSelect}:{stops:Stop[];position:Position|null;selected:number;onSelect:(id:number)=>void}){
const el=useRef<HTMLDivElement>(null), map=useRef<L.Map|null>(null), markers=useRef<L.LayerGroup|null>(null), user=useRef<L.LayerGroup|null>(null), callback=useRef(onSelect);
callback.current=onSelect;
useEffect(()=>{if(!el.current)return;const m=L.map(el.current,{scrollWheelZoom:false}).setView([-34.4723,-57.8515],17);map.current=m;L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(m);markers.current=L.layerGroup().addTo(m);user.current=L.layerGroup().addTo(m);return()=>{m.remove();map.current=null;};},[]);
useEffect(()=>{if(!map.current||!markers.current)return;markers.current.clearLayers();for(const s of stops){L.marker([s.lat,s.lng],{icon:L.divIcon({className:'pin',html:'<span class="'+(s.id===selected?'active':'')+'">'+s.id+'</span>',iconSize:[36,36],iconAnchor:[18,18]}),title:s.name,alt:s.name}).on('click',()=>callback.current(s.id)).addTo(markers.current);} },[stops,selected]);
useEffect(()=>{if(!map.current||!stops.length)return;map.current.fitBounds(L.latLngBounds(stops.map(s=>[s.lat,s.lng] as L.LatLngTuple)),{padding:[35,35],maxZoom:18});},[stops]);
useEffect(()=>{if(!user.current)return;user.current.clearLayers();if(position){L.circle([position.lat,position.lng],{radius:position.accuracy,color:'#1763a0',weight:1,fillOpacity:.08}).addTo(user.current);L.circleMarker([position.lat,position.lng],{radius:8,color:'white',weight:3,fillColor:'#1763a0',fillOpacity:1}).bindTooltip('Estás aquí').addTo(user.current);}},[position]);
return <div ref={el} className="map" aria-label="Mapa de las paradas del día"/>;}
