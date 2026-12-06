import type {Stop} from './stops';
export type Position={lat:number;lng:number;accuracy:number};
const rad=(v:number)=>v*Math.PI/180;
export function distance(a:Position,b:Stop){const dlat=rad(b.lat-a.lat),dlng=rad(b.lng-a.lng);const h=Math.sin(dlat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dlng/2)**2;return 6371000*2*Math.asin(Math.sqrt(Math.min(1,h)));}
export function bearing(a:Position,b:Stop){const x=Math.sin(rad(b.lng-a.lng))*Math.cos(rad(b.lat));const y=Math.cos(rad(a.lat))*Math.sin(rad(b.lat))-Math.sin(rad(a.lat))*Math.cos(rad(b.lat))*Math.cos(rad(b.lng-a.lng));return (Math.atan2(x,y)*180/Math.PI+360)%360;}
export function formatDistance(meters:number):string{
 if(!Number.isFinite(meters)||meters<0)return 'Distancia no disponible';
 if(meters<1000)return Math.round(meters)+' m';
 return new Intl.NumberFormat('es-UY',{maximumFractionDigits:meters<100?0:meters<100000?1:0}).format(meters/1000)+' km';
}
export function directions(stop:Stop,position?:Position|null):string{
 const params=new URLSearchParams({api:'1',travelmode:'walking',dir_action:'navigate',destination:stop.name+', Colonia del Sacramento, Uruguay'});
 if(position&&Number.isFinite(position.lat)&&Number.isFinite(position.lng)&&Math.abs(position.lat)<=90&&Math.abs(position.lng)<=180&&Number.isFinite(position.accuracy)&&position.accuracy>=0&&position.accuracy<=100){
  params.set('origin',position.lat+','+position.lng);
 }
 return 'https://www.google.com/maps/dir/?'+params.toString();
}
