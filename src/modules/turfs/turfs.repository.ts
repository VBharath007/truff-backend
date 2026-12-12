import {Injectable} from '@nestjs/common';
import {createHash,randomUUID} from 'node:crypto';
import {FieldPath,Transaction,DocumentReference} from 'firebase-admin/firestore';
import {FirebaseProvider} from '../../database/firebase.module';
import {DomainError} from '../../common/errors/domain-error';
import type {Actor} from '../../common/actor';
export const fail=(status:number,code:string,message:string):never=>{throw new DomainError(status,code,message);};
export function safeId(id:string){if(!/^[a-zA-Z0-9_-]{1,128}$/.test(id))fail(404,'NOT_FOUND','Record not found.');return id;}
function canonical(v:any):string{if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';return JSON.stringify(v);}
export function geohash(lat:number,lng:number){let bits=0,n=0,result='',even=true;const ranges=[[-180,180],[-90,90]],alphabet='0123456789bcdefghjkmnpqrstuvwxyz';while(result.length<9){const a=ranges[even?0:1],mid=(a[0]+a[1])/2,val=even?lng:lat;n=(n<<1)|(val>=mid?1:0);if(val>=mid)a[0]=mid;else a[1]=mid;even=!even;if(++bits===5){result+=alphabet[n];bits=0;n=0;}}return result;}
export function publicView(v:any){return {id:v.id,slug:v.slug,name:v.name,address:v.address,coordinates:v.coordinates,sports:v.sports,facilities:v.facilities,description:v.description??'',contactPhone:v.contactPhone??'',images:(v.images??[]).map((i:any)=>({id:i.id,url:i.url,width:i.width,height:i.height,alt:i.alt,position:i.position})),coverImageId:v.coverImageId??null};}
@Injectable() export class TurfsRepository{
 constructor(readonly fb:FirebaseProvider){}
 ref(collection:string,id:string){return this.fb.db.collection(collection).doc(safeId(id));}
 async approved(tx:Transaction,a:Actor){const [u,o]=await tx.getAll(this.ref('users',a.uid),this.ref('owners',a.uid));if(u.data()?.status!=='ACTIVE'||o.data()?.status!=='APPROVED'||o.data()?.uid!==a.uid)fail(403,'FORBIDDEN','Approved active owner required.');}
 async own(tx:Transaction,a:Actor,id:string){const ref=this.ref('turfs',id),s=await tx.get(ref);if(!s.exists||s.data()?.ownerId!==a.ownerId)fail(404,'NOT_FOUND','Venue not found.');return {ref,data:{...s.data()!,id:s.id} as any};}
 version(v:any,expected:number){if(v.version!==expected)fail(409,'STALE_VERSION','This record changed. Reload before saving.');}
 editable(v:any){if(v.status==='ARCHIVED')fail(422,'POLICY_VIOLATION','Archived venues cannot be edited.');}
 async mutation(a:Actor,op:string,key:string,input:any,fn:(tx:Transaction)=>Promise<any>){
 if(!key||key.length<16||key.length>128)fail(400,'VALIDATION_ERROR','A 16–128 character Idempotency-Key is required.');
 const hash=(s:string)=>createHash('sha256').update(s).digest('hex');const ref=this.ref('idempotencyRecords',hash(a.uid+':'+op+':'+key)),requestHash=hash(canonical(input));
 return this.fb.db.runTransaction(async tx=>{await this.approved(tx,a);const saved=await tx.get(ref);if(saved.exists){if(saved.data()?.requestHash!==requestHash)fail(409,'IDEMPOTENCY_MISMATCH','Idempotency key was reused for different data.');return saved.data()!.response;}
 const response=await fn(tx);tx.create(ref,{requestHash,response,createdAt:new Date().toISOString()});tx.create(this.fb.db.collection('auditLogs').doc(),{actor:a.uid,action:op,target:response.id??input.id??null,timestamp:new Date().toISOString()});return response;});
 }
 async getOwn(a:Actor,id:string){return this.fb.db.runTransaction(async tx=>{await this.approved(tx,a);return (await this.own(tx,a,id)).data;});}
 async listOwn(a:Actor){return (await this.fb.db.collection('turfs').where('ownerId','==',a.ownerId!).orderBy(FieldPath.documentId()).limit(100).get()).docs.map(d=>({id:d.id,...d.data()}));}
 async liveConflicts(tx:Transaction,resourceIds:string[]){for(const id of resourceIds){const result=await tx.get(this.fb.db.collection('bookings').where('resourceId','==',id).where('status','in',['PENDING_OWNER','CONFIRMED']));if(result.docs.some(s=>{const b=s.data();return b.status==='CONFIRMED'?Date.parse(b.endAt)>Date.now():Date.parse(b.expiresAt)>Date.now();}))fail(409,'CONFLICT','Live bookings or requests must be resolved before changing this resource.');}}
 async publicDetail(slug:string){const s=await this.ref('publicTurfs',slug).get();if(!s.exists)fail(404,'NOT_FOUND','Venue not found.');const d=s.data()!,o=await this.ref('owners',d.ownerId).get(),u=await this.ref('users',d.ownerId).get();if(o.data()?.status!=='APPROVED'||u.data()?.status!=='ACTIVE')fail(404,'NOT_FOUND','Venue not found.');return d.projection;}
}
