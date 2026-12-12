import {Injectable} from '@nestjs/common';
import {FieldPath,FieldValue} from 'firebase-admin/firestore';
import {FirebaseProvider} from '../../database/firebase.module';
import {safeId} from '../turfs/turfs.repository';
import {problem} from '../scheduling/engine';
import type {Actor} from '../../common/actor';
export function notificationView(id:string,d:any){return{id,action:d.action,...(d.bookingId?{bookingId:d.bookingId}:{}),createdAt:d.createdAt,readAt:d.readAt??null};}
@Injectable()export class NotificationsRepository{
 constructor(readonly fb:FirebaseProvider){}
 async list(a:Actor,cursor?:string,limit=20){let q=this.fb.db.collection('notifications').where('uid','==',a.uid).orderBy(FieldPath.documentId()).limit(limit+1);if(cursor)q=q.startAfter(safeId(cursor));const rows=await q.get();return{data:rows.docs.slice(0,limit).map(s=>notificationView(s.id,s.data())),meta:{limit,...(rows.size>limit?{nextCursor:rows.docs[limit-1].id}:{})}};}
 read(a:Actor,id:string){return this.fb.db.runTransaction(async tx=>{const ref=this.fb.db.collection('notifications').doc(safeId(id)),snap=await tx.get(ref),d=snap.data();if(!d||d.uid!==a.uid)problem(404,'NOT_FOUND','Notification not found.');const readAt=d!.readAt??new Date().toISOString();if(!d!.readAt){tx.update(ref,{readAt});tx.set(this.fb.db.collection('userRevisions').doc(a.uid),{notification:FieldValue.increment(1)},{merge:true});}return notificationView(id,{...d,readAt});});}
}
