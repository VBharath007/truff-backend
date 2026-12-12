import {Injectable} from '@nestjs/common';
import {FirebaseProvider} from '../../database/firebase.module';
import {TurfsRepository} from '../turfs/turfs.repository';
import type {Actor} from '../../common/actor';
import {problem} from '../scheduling/engine';
@Injectable() export class OwnerWorkspaceRepository{
 constructor(readonly fb:FirebaseProvider,readonly venues:TurfsRepository){}
 snapshot(a:Actor,start:string,end:string){return this.fb.db.runTransaction(async tx=>{await this.venues.approved(tx,a);const bookings=await tx.get(this.fb.db.collection('bookings').where('ownerId','==',a.ownerId).where('startAt','>=',start).where('startAt','<',end).limit(1001));const venues=await tx.get(this.fb.db.collection('turfs').where('ownerId','==',a.ownerId).limit(101));if(bookings.size>1000||venues.size>100)problem(422,'POLICY_VIOLATION','This overview exceeds its safe record limit. Use scoped booking history.');return{bookings:bookings.docs.map(d=>({id:d.id,...d.data()})),venues:venues.docs.map(d=>d.data())};},{readOnly:true});}
}
