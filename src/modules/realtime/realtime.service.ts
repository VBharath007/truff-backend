import {Injectable,OnModuleDestroy} from '@nestjs/common';
import type {Actor} from '../../common/actor';
import {SchedulingRepository} from '../scheduling/scheduling.repository';
import {date,instant,DAY,problem} from '../scheduling/engine';
import {safeId} from '../turfs/turfs.repository';
import {RealtimeRepository} from './realtime.repository';
export type StreamScope={scope:'availability';resourceId:string;date:string}|{scope:'me'|'owner'};
export function parseScope(q:Record<string,unknown>):StreamScope{if(Object.keys(q).some(k=>!['scope','resourceId','date'].includes(k)))problem(400,'VALIDATION_ERROR','Unknown stream parameter.');if(q.scope==='availability'){if(typeof q.resourceId!=='string'||typeof q.date!=='string')problem(400,'VALIDATION_ERROR','Court and date required.');safeId(q.resourceId as string);date(q.date as string);if(instant(q.date as string,0)>Date.now()+30*DAY||instant(q.date as string,1440)<Date.now()-DAY)problem(422,'POLICY_VIOLATION','Date outside calendar range.');return q as StreamScope;}if(!['me','owner'].includes(q.scope as string)||q.resourceId!==undefined||q.date!==undefined)problem(400,'VALIDATION_ERROR','Choose a supported stream scope.');return q as StreamScope;}
@Injectable() export class RealtimeService implements OnModuleDestroy{
 private stops=new Set<()=>void>();private pending=0;
 constructor(readonly repo:RealtimeRepository,readonly store:SchedulingRepository){}
 async authorize(scope:StreamScope,actor?:Actor){await this.store.fb.db.runTransaction(async tx=>{if(scope.scope==='availability')await this.store.published(tx,scope.resourceId);else{if(!actor)problem(401,'UNAUTHENTICATED','Sign in required.');await this.store.active(tx,actor!);if(scope.scope==='owner')await this.store.venues.approved(tx,actor!);}});}
 async prepare(scope:StreamScope,actor:Actor|undefined,peer:string){if(this.stops.size+this.pending>=100)problem(429,'RATE_LIMITED','Stream capacity reached.');this.pending++;try{await this.authorize(scope,actor);return await this.repo.claim(scope.scope==='availability'?'ip:'+peer:'user:'+actor!.uid);}finally{this.pending--;}}
 start(scope:StreamScope,actor:Actor|undefined,lease:{key:string;id:string},emit:(event:string,data:object,id?:string)=>boolean,close:()=>void,reauth:()=>Promise<Actor|undefined>){let ended=false,busy=false;const listeners:Array<()=>void>=[];let heartbeat:ReturnType<typeof setInterval>,lifetime:ReturnType<typeof setTimeout>;const stop=()=>{if(ended)return;ended=true;clearInterval(heartbeat);clearTimeout(lifetime);for(const unsubscribe of listeners)unsubscribe();this.stops.delete(stop);void this.repo.release(lease.key,lease.id).catch(()=>{});close();};const send=(event:string,data:object,id?:string)=>{if(!ended&&!emit(event,data,id))stop();};this.stops.add(stop);
 send('reset',{refetch:true});
 if(scope.scope==='availability'){
 for(const [collection,key]of [['calendarRevisions',scope.resourceId+'_'+scope.date],['schedules',scope.resourceId],['pricingRules',scope.resourceId],['resources',scope.resourceId]])listeners.push(this.repo.watch(collection,key,(_,version)=>send('availability.changed',{resourceId:scope.resourceId,localDate:scope.date,revision:collection+':'+version},collection+':'+version),stop));
 }else{let booking=-1,notification=-1;listeners.push(this.repo.watch('userRevisions',actor!.uid,d=>{if((d.booking??0)!==booking){booking=d.booking??0;send('booking.changed',{revision:String(booking)},'booking:'+booking);}if((d.notification??0)!==notification){notification=d.notification??0;send('notification.created',{revision:String(notification)},'notification:'+notification);}},stop));}
 heartbeat=setInterval(()=>{if(busy||ended)return;busy=true;void(async()=>{try{const current=await reauth();if(actor&&current?.uid!==actor.uid)throw Error('Identity changed');await this.authorize(scope,current);await this.repo.update(lease.key,lease.id);send('heartbeat',{serverTime:new Date().toISOString()});}catch{stop();}finally{busy=false;}})();},15000);
 lifetime=setTimeout(()=>{send('reset',{refetch:true});stop();},240000);return stop;
 }
 onModuleDestroy(){for(const stop of [...this.stops])stop();}
}
