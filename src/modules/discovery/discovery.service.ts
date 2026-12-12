import {Injectable} from '@nestjs/common';
import {createHash} from 'node:crypto';
import {DiscoveryQuery} from './dto';
import {DiscoveryRepository,SearchFilter} from './discovery.repository';
import {distanceKm,directions,normalize} from './geo';
import {fail} from '../turfs/turfs.repository';
const digest=(x:any)=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
@Injectable() export class DiscoveryService{
 constructor(readonly repo:DiscoveryRepository){}
 async search(q:DiscoveryQuery,client?:string){if(client)await this.repo.throttle(client);const geo=q.lat!==undefined||q.lng!==undefined;if(geo&&(q.lat===undefined||q.lng===undefined)||!geo&&q.radiusKm!==undefined)fail(400,'VALIDATION_ERROR','Provide both latitude and longitude for a radius search.');const f:SearchFilter={...(geo?{lat:q.lat,lng:q.lng,radiusKm:q.radiusKm??5}:{}),...(q.city?{city:normalize(q.city)}:{}),...(q.area?{area:normalize(q.area)}:{}),...(q.sport?{sport:normalize(q.sport)}:{}),...(q.maxPricePaise!==undefined?{maxPricePaise:q.maxPricePaise}:{})};for(const key of ['city','area','sport'] as const)if(q[key]!==undefined&&!f[key])fail(400,'VALIDATION_ERROR','Search text cannot be blank.');const limit=q.limit??20,filterHash=digest(f),candidates=await this.repo.candidates(f);
 const byVenue=new Map<string,any>();for(const row of candidates){const v=row.projection,d=geo?distanceKm({lat:q.lat!,lng:q.lng!},v.coordinates):undefined;if(d!==undefined&&d>(f.radiusKm!+1e-9))continue;const result={...v,...(d!==undefined?{distanceKm:d}:{}),...(row.hasPrice?{baseHourPricePaise:row.minBasePricePaise}:{}),directionsUrl:directions(v.coordinates)};if(!byVenue.has(v.id)||row.slug<byVenue.get(v.id).slug)byVenue.set(v.id,result);}
 const rows=[...byVenue.values()].sort((a,b)=>geo?(a.distanceKm-b.distanceKm)||(a.slug<b.slug?-1:a.slug>b.slug?1:0):(a.slug<b.slug?-1:a.slug>b.slug?1:0));const snapshot=digest(rows);let offset=0;
 if(q.cursor){let c:any;try{c=JSON.parse(Buffer.from(q.cursor,'base64url').toString('utf8'));}catch{fail(400,'VALIDATION_ERROR','Invalid search cursor.');}if(c?.v!==1||c?.filter!==filterHash||typeof c?.last!=='string')fail(400,'VALIDATION_ERROR','Cursor does not match these search filters.');if(c.snapshot!==snapshot)fail(409,'SEARCH_CHANGED','Listings changed since the previous page. Refresh this search.');const i=rows.findIndex(r=>r.slug===c.last);if(i<0)fail(400,'VALIDATION_ERROR','Cursor result is no longer present.');offset=i+1;}
 const data=rows.slice(offset,offset+limit),next=offset+limit<rows.length?Buffer.from(JSON.stringify({v:1,filter:filterHash,snapshot,last:data.at(-1).slug})).toString('base64url'):undefined;
 return {data,meta:{limit,...(next?{nextCursor:next}:{}),total:rows.length,sort:geo?'distance':'slug',distanceType:'straight-line',...(geo?{origin:{lat:q.lat!,lng:q.lng!},radiusKm:f.radiusKm}:{}),candidateLimit:500}};
 }
}
