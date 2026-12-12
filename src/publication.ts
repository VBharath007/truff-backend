import {searchFields} from './modules/discovery/search-index';
import 'reflect-metadata';
import {FirebaseProvider} from './database/firebase.module';
import {publicView,safeId} from './modules/turfs/turfs.repository';
/** Restricted operator CLI. No public endpoint or browser operator panel. */
export async function reviewPublication(fb:FirebaseProvider,token:string,id:string,version:number,decision:'PUBLISHED'|'REJECTED',reason:string){
 if(!token||!Number.isInteger(version)||!['PUBLISHED','REJECTED'].includes(decision)||!reason?.trim())throw Error('Token, version, decision and reason required');
 const decoded=await fb.auth.verifyIdToken(token,true),identity=await fb.auth.getUser(decoded.uid);
 if(identity.disabled||!identity.emailVerified||Date.now()/1000-decoded.auth_time>300)throw Error('Recent verified operator identity required');
 const ref=fb.db.collection('turfs').doc(safeId(id));
 return fb.db.runTransaction(async tx=>{
  const [op,account,venue]=await tx.getAll(fb.db.collection('operators').doc(identity.uid),fb.db.collection('users').doc(identity.uid),ref);
  if(op.data()?.canApprovePublications!==true||op.data()?.status!=='ACTIVE'||account.data()?.status!=='ACTIVE')throw Error('Publication operator required');
  const v=venue.data();if(!v||v.status!=='PENDING_REVIEW'||v.version!==version)throw Error('Pending venue at exact reviewed version required');
  const [owner,user]=await tx.getAll(fb.db.collection('owners').doc(v.ownerId),fb.db.collection('users').doc(v.ownerId));
  if(owner.data()?.status!=='APPROVED'||user.data()?.status!=='ACTIVE')throw Error('Active approved owner required');
  const courts=await tx.get(fb.db.collection('resources').where('turfId','==',id).where('active','==',true));
  if(decision==='PUBLISHED'&&courts.empty)throw Error('Active court required');
  const now=new Date().toISOString();
  if(decision==='PUBLISHED'){const projection={...publicView({...v,id}),resources:courts.docs.map(d=>({id:d.id,name:d.data().name,sport:d.data().sport,allowedDurations:d.data().allowedDurations}))};const fields=await searchFields(tx,fb.db,projection);tx.set(fb.db.collection('publicTurfs').doc(v.slug),{ownerId:v.ownerId,version,projection,...fields,publishedAt:now});}
  tx.update(ref,{status:decision==='PUBLISHED'?'PUBLISHED':'DRAFT',version:version+1,reviewedAt:now});
  tx.create(fb.db.collection('auditLogs').doc(),{actor:identity.uid,action:'PUBLICATION_'+decision,target:id,reviewedVersion:version,reason:reason.trim(),timestamp:now});
  return {id,status:decision,version:version+1};
 });
}
if(require.main===module){const[id,version,decision,reason]=process.argv.slice(2);reviewPublication(new FirebaseProvider(),process.env.OPERATOR_ID_TOKEN??'',id,Number(version),decision as 'PUBLISHED',reason).then(()=>console.log('Publication review recorded.')).catch(()=>{console.error('Publication review failed. Check authorization, pending state and exact version.');process.exitCode=1;});}
