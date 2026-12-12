import 'reflect-metadata';
import {FieldPath} from 'firebase-admin/firestore';
import {FirebaseProvider} from './database/firebase.module';
/** Explicit one-time migration of pre-Phase-10 pending events. Safe to restart. */
async function run(){const fb=new FirebaseProvider();if(!fb.config.emulator&&process.argv[2]!==fb.config.projectId)throw Error('Exact live project argument required');let cursor:string|undefined,count=0;try{for(;;){let q=fb.db.collection('notificationOutbox').orderBy(FieldPath.documentId()).limit(100);if(cursor)q=q.startAfter(cursor);const rows=await q.get();if(rows.empty)break;for(const row of rows.docs){await fb.db.runTransaction(async tx=>{const d=(await tx.get(row.ref)).data();if(d?.status==='PENDING'&&!d.nextAttemptAt){tx.update(row.ref,{nextAttemptAt:d.createdAt??new Date().toISOString()});}});count++;}cursor=rows.docs.at(-1)!.id;}console.log(JSON.stringify({scanned:count}));}finally{await fb.db.terminate();}}
if(require.main===module)run().catch(()=>{console.error('Outbox migration failed. Verify trusted configuration and exact project argument.');process.exitCode=1;});
