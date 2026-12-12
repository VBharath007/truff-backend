import { Injectable } from '@nestjs/common';
import { FirebaseProvider } from '../../database/firebase.module';
import { DomainError } from '../../common/errors/domain-error';
import type {Actor} from '../../common/actor';
import type {UserRecord} from 'firebase-admin/auth';
import {createHash} from 'node:crypto';
@Injectable()
export class AccountsRepository{
 constructor(private readonly fb:FirebaseProvider){}
 async account(user:UserRecord){
 const ref=this.fb.db.collection('users').doc(user.uid);
 return this.fb.db.runTransaction(async tx=>{const snap=await tx.get(ref);if(snap.exists)return snap.data()!;
 const data={uid:user.uid,name:user.displayName??'',status:'ACTIVE',createdAt:new Date().toISOString()};tx.create(ref,data);return data;});
 }
 async updateName(uid:string,name:string){await this.fb.db.collection('users').doc(uid).update({name:name.trim(),updatedAt:new Date().toISOString()});}
 async owner(uid:string){const s=await this.fb.db.collection('owners').doc(uid).get();return s.data();}
 async sessionRevoked(hash:string){return (await this.fb.db.collection('revokedSessions').doc(hash).get()).exists;}
 async revokeSession(hash:string){await this.fb.db.collection('revokedSessions').doc(hash).set({revokedAt:new Date().toISOString(),expiresAt:new Date(Date.now()+5*86400000)});}
 async throttle(key:string,limit:number){const bucket=Math.floor(Date.now()/60000);const ref=this.fb.db.collection('rateLimits').doc(createHash('sha256').update(key+':'+bucket).digest('hex'));
 await this.fb.db.runTransaction(async tx=>{const s=await tx.get(ref);const count=s.data()?.count??0;if(count>=limit)throw new DomainError(429,'RATE_LIMITED','Too many attempts. Try again in a minute.');tx.set(ref,{count:count+1,expiresAt:new Date((bucket+2)*60000)});});}
 async ownedTurf(actor:Actor,id:string){if(!/^[a-zA-Z0-9_-]{1,128}$/.test(id))throw new DomainError(404,'NOT_FOUND','Venue not found.');const s=await this.fb.db.collection('turfs').doc(id).get();if(!s.exists||s.data()?.ownerId!==actor.ownerId)throw new DomainError(404,'NOT_FOUND','Venue not found.');return {id:s.id,...s.data()};}
 async ownerTurfs(actor:Actor){const result=await this.fb.db.collection('turfs').where('ownerId','==',actor.ownerId!).limit(20).get();return result.docs.map(d=>({id:d.id,name:d.data().name,slug:d.data().slug,status:d.data().status,version:d.data().version}));}
}
