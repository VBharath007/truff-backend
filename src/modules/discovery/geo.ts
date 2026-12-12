import {distanceBetween,geohashQueryBounds,geohashForLocation} from 'geofire-common';
export const normalize=(s:string)=>s.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
export const hashPoint=(p:{lat:number;lng:number})=>geohashForLocation([p.lat,p.lng],9);
export const bounds=(lat:number,lng:number,radiusKm:number)=>geohashQueryBounds([lat,lng],radiusKm*1000);
export const distanceKm=(a:{lat:number;lng:number},b:{lat:number;lng:number})=>distanceBetween([a.lat,a.lng],[b.lat,b.lng]);
export function directions(p:{lat:number;lng:number}){return 'https://www.google.com/maps/dir/?'+new URLSearchParams({api:'1',destination:p.lat+','+p.lng}).toString();}
