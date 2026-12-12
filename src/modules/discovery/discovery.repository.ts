import {Injectable} from '@nestjs/common';
import {createHash} from 'node:crypto';
import {Query} from 'firebase-admin/firestore';
import {FirebaseProvider} from '../../database/firebase.module';
import {bounds} from './geo';
import {fail} from '../turfs/turfs.repository';
export type SearchFilter={lat?:number;lng?:number;radiusKm?:number;city?:string;area?:string;sport?:string;maxPricePaise?:number};
export const CANDIDATE_LIMIT=500;
@Injectable() export class DiscoveryRepository{
 constructor(readonly fb:FirebaseProvider){}
 async throttle(client:string){const bucket=Math.floor(Date.now()/60000),ref=this.fb.db.collection('rateLimits').doc(createHash('sha256').update('discovery:'+client+':'+bucket).digest('hex'));await this.fb.db.runTransaction(async tx=>{const row=await tx.get(ref),count=row.data()?.count??0;if(count>=60)fail(429,'RATE_LIMITED','Too many searches. Please wait a minute and retry.');tx.set(ref,{count:count+1,expiresAt:new Date((bucket+2)*60000)});});}
 candidates(f:SearchFilter){return this.fb.db.runTransaction(async tx=>{
  const ready=await tx.get(this.fb.db.collection('system').doc('discoveryIndex'));
  if(ready.data()?.version!==1||ready.data()?.ready!==true)fail(503,'DEPENDENCY_UNAVAILABLE','Discovery index is being prepared. Please try again later.');
  let base:Query=this.fb.db.collection('publicTurfs').where('searchVersion','==',1);
  if(f.city)base=base.where('cityKey','==',f.city);if(f.area)base=base.where('areaKey','==',f.area);if(f.sport)base=base.where('sportKeys','array-contains',f.sport);
  if(f.maxPricePaise!==undefined)base=base.where('hasPrice','==',true).where('minBasePricePaise','<=',f.maxPricePaise);
  const ranges=f.lat!==undefined?bounds(f.lat,f.lng!,f.radiusKm!):[null];const unique=new Map<string,any>();
  for(const range of ranges){let q=base;if(range)q=q.where('geohash','>=',range[0]).where('geohash','<=',range[1]).orderBy('geohash');if(f.maxPricePaise!==undefined)q=q.orderBy('minBasePricePaise');const rows=await tx.get(q.limit(CANDIDATE_LIMIT+1));if(rows.size>CANDIDATE_LIMIT)fail(422,'SEARCH_TOO_BROAD','Too many venues in this search. Reduce radius or add city, area, sport or price filters.');for(const row of rows.docs)unique.set(row.id,{slug:row.id,...row.data()});if(unique.size>CANDIDATE_LIMIT)fail(422,'SEARCH_TOO_BROAD','Search exceeds the safe candidate limit. Narrow your filters.');}
  const rows=[...unique.values()],owners=[...new Set(rows.map(r=>r.ownerId))];const status=new Map<string,boolean>();for(const id of owners){const[o,u]=await tx.getAll(this.fb.db.collection('owners').doc(id),this.fb.db.collection('users').doc(id));const active=!u.exists||u.data()?.status!=='SUSPENDED';status.set(id,o.data()?.status==='APPROVED'&&active);}
  return rows.filter(r=>status.get(r.ownerId));
 },{readOnly:true});}
}
