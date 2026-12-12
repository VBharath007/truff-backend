import {Injectable} from '@nestjs/common';
import {createHash,randomUUID} from 'node:crypto';
import {FirebaseProvider} from '../../database/firebase.module';
import {problem} from '../scheduling/engine';
@Injectable() export class RealtimeRepository{
 constructor(readonly fb:FirebaseProvider){}
 async claim(principal:string){const key=createHash('sha256').update(principal).digest('hex'),id=randomUUID();await this.update(key,id,true);return{key,id};}
 async update(key:string,id:string,claim=false){return this.fb.db.runTransaction(async tx=>{const ref=this.fb.db.collection('streamLeases').doc(key),old=(await tx.get(ref)).data(),now=Date.now(),entries=(old?.entries??[]).filter((e:any)=>e.until>now&&e.id!==id);const window=Math.floor(now/60000),attempts=old?.window===window?(old?.attempts??0):0;if(claim&&attempts>=30)problem(429,'RATE_LIMITED','Stream reconnect limit reached.');if(entries.length>=5)problem(429,'RATE_LIMITED','Too many live streams. Close another tab and retry.');if(!claim&&!old?.entries?.some((e:any)=>e.id===id&&e.until>now))problem(409,'CONFLICT','Stream lease ended. Reconnect.');tx.set(ref,{window,attempts:attempts+(claim?1:0),entries:[...entries,{id,until:now+60000}]});});}
 release(key:string,id:string){return this.fb.db.runTransaction(async tx=>{const ref=this.fb.db.collection('streamLeases').doc(key),old=await tx.get(ref);if(old.exists)tx.update(ref,{entries:(old.data()?.entries??[]).filter((e:any)=>e.id!==id&&e.until>Date.now())});});}
 watch(collection:string,id:string,change:(data:any,version:string)=>void,error:()=>void){return this.fb.db.collection(collection).doc(id).onSnapshot(s=>change(s.data()??{},s.updateTime?.toMillis().toString()??'0'),error);}
}
