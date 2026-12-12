import {Injectable} from '@nestjs/common';
import {Transaction} from 'firebase-admin/firestore';
import {createHash} from 'node:crypto';
import {FirebaseProvider} from '../../database/firebase.module';
import type {Actor} from '../../common/actor';
import {TurfsRepository} from '../turfs/turfs.repository';
import {emptyPricing,emptySchedule,problem} from './engine';
function canonical(x:any):string{return Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().filter(k=>x[k]!==undefined).map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);}
@Injectable() export class SchedulingRepository{
 constructor(readonly fb:FirebaseProvider,readonly venues:TurfsRepository){}
 ref(c:string,id:string){return this.venues.ref(c,id);}
 async active(tx:Transaction,a:Actor){if((await tx.get(this.ref('users',a.uid))).data()?.status!=='ACTIVE')problem(403,'FORBIDDEN','Active account required.');}
 async own(tx:Transaction,a:Actor,id:string){await this.venues.approved(tx,a);const r=(await tx.get(this.ref('resources',id))).data();if(!r||r.ownerId!==a.ownerId)problem(404,'NOT_FOUND','Court not found.');const venue=await this.venues.own(tx,a,r!.turfId);this.venues.editable(venue.data);return r!;}
 async configuration(tx:Transaction,id:string){const [s,p]=await tx.getAll(this.ref('schedules',id),this.ref('pricingRules',id));return {schedule:s.data()??emptySchedule(),pricing:p.data()??emptyPricing()} as any;}
 async published(tx:Transaction,id:string){const r=(await tx.get(this.ref('resources',id))).data();if(!r||!r.active)problem(404,'NOT_FOUND','Court is not available.');const v=(await tx.get(this.ref('turfs',r!.turfId))).data();if(!v||v.status==='ARCHIVED')problem(404,'NOT_FOUND','Venue is not available.');const [p,o,u]=await tx.getAll(this.ref('publicTurfs',v!.slug),this.ref('owners',r!.ownerId),this.ref('users',r!.ownerId));if(!p.exists||o.data()?.status!=='APPROVED'||u.data()?.status!=='ACTIVE'||!p.data()?.projection.resources?.some((c:any)=>c.id===id))problem(404,'NOT_FOUND','Published active court required.');return r!;}
 locks(tx:Transaction,ids:string[]){return tx.getAll(...ids.map(id=>this.ref('inventoryLocks',id)));}
 live(tx:Transaction,id:string){return tx.get(this.fb.db.collection('bookings').where('resourceId','==',id).where('status','in',['PENDING_OWNER','CONFIRMED']));}
 mutation(a:Actor,op:string,key:string,input:any,fn:(tx:Transaction)=>Promise<any>){if(!key||key.length<16||key.length>128)problem(400,'VALIDATION_ERROR','A 16–128 character Idempotency-Key is required.');const hash=(s:string)=>createHash('sha256').update(s).digest('hex'),ref=this.ref('idempotencyRecords',hash(a.uid+':'+op+':'+key)),requestHash=hash(canonical(input));return this.fb.db.runTransaction(async tx=>{await this.active(tx,a);const old=await tx.get(ref);if(old.exists){if(old.data()?.requestHash!==requestHash)problem(409,'IDEMPOTENCY_MISMATCH','Idempotency key was reused for different data.');return old.data()!.response;}const response=await fn(tx);tx.create(ref,{requestHash,response,createdAt:new Date().toISOString()});tx.create(this.fb.db.collection('auditLogs').doc(),{actor:a.uid,action:op,timestamp:new Date().toISOString()});return response;});}
}
