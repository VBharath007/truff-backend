import {Injectable} from '@nestjs/common';
import {createHash} from 'node:crypto';
import {FirebaseProvider} from '../../database/firebase.module';
import {DomainError} from '../../common/errors/domain-error';
import {ApplicationDto} from '../auth/dto';
@Injectable() export class OwnersRepository{
 constructor(private readonly fb:FirebaseProvider){}
 async apply(uid:string,input:ApplicationDto,key:string){
 const payload={businessName:input.businessName.trim(),contactName:input.contactName.trim(),contactPhone:input.contactPhone,city:input.city.trim()};
 const hash=(s:string)=>createHash('sha256').update(s).digest('hex');const idem=this.fb.db.collection('idempotencyRecords').doc(hash(uid+':owner-application:'+key));const ref=this.fb.db.collection('ownerApplications').doc(uid);
 return this.fb.db.runTransaction(async tx=>{const [saved,existing]=await tx.getAll(idem,ref);const requestHash=hash(JSON.stringify(payload));if(saved.exists){if(saved.data()?.requestHash!==requestHash)throw new DomainError(409,'IDEMPOTENCY_MISMATCH','Use a new key for a different request.');return saved.data()!.response;}
 if(existing.exists)throw new DomainError(409,'CONFLICT','An application already exists.');const data={id:uid,uid,...payload,status:'PENDING',createdAt:new Date().toISOString()};const response={id:uid,status:data.status,createdAt:data.createdAt};tx.create(ref,data);tx.create(idem,{requestHash,response,createdAt:data.createdAt});return response;});
 }
 async mine(uid:string){const s=await this.fb.db.collection('ownerApplications').doc(uid).get();if(!s.exists)throw new DomainError(404,'NOT_FOUND','No owner application yet.');const d=s.data()!;return {id:s.id,status:d.status,createdAt:d.createdAt};}
}
