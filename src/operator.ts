import 'reflect-metadata';
import {FirebaseProvider} from './database/firebase.module';
import {DomainError} from './common/errors/domain-error';
export async function reviewOwner(fb:FirebaseProvider,token:string,targetUid:string,decision:'APPROVED'|'REJECTED'|'SUSPENDED',reason:string){
 if(!token||!targetUid||!['APPROVED','REJECTED','SUSPENDED'].includes(decision)||!reason.trim())throw new Error('Operator token, target, decision and reason required');
 const decoded=await fb.auth.verifyIdToken(token,true);const user=await fb.auth.getUser(decoded.uid);
 if(user.disabled||!user.emailVerified||Date.now()/1000-decoded.auth_time>300)throw new Error('Recent verified operator identity required');
 const op=fb.db.collection('operators').doc(user.uid);const application=fb.db.collection('ownerApplications').doc(targetUid);const owner=fb.db.collection('owners').doc(targetUid);const account=fb.db.collection('users').doc(targetUid);const audit=fb.db.collection('auditLogs').doc();
 await fb.db.runTransaction(async tx=>{const [operator,a,o,u,operatorAccount]=await tx.getAll(op,application,owner,account,fb.db.collection('users').doc(user.uid));
 if(operator.data()?.canApproveOwners!==true||operator.data()?.status!=='ACTIVE'||operatorAccount.data()?.status!=='ACTIVE'||u.data()?.status!=='ACTIVE')throw new Error('Operator or target account unavailable');
 if(!a.exists)throw new Error('Application not found');
 if(decision==='APPROVED'&&a.data()?.status!=='PENDING')throw new Error('Only pending applications can be approved');
 if(decision==='REJECTED'&&a.data()?.status!=='PENDING')throw new Error('Only pending applications can be rejected');
 if(decision==='SUSPENDED'&&o.data()?.status!=='APPROVED')throw new Error('Only approved owners can be suspended');
 const now=new Date().toISOString();tx.update(application,{status:decision,reviewedAt:now});if(decision!=='REJECTED')tx.set(owner,{uid:targetUid,status:decision,reviewedAt:now});tx.create(audit,{actor:user.uid,action:'OWNER_'+decision,target:targetUid,previousStatus:a.data()?.status,reason:reason.trim(),timestamp:now});
 });
 if(decision==='SUSPENDED')await fb.auth.revokeRefreshTokens(targetUid);
}
if(require.main===module){const [target,decision,reason]=process.argv.slice(2);reviewOwner(new FirebaseProvider(),process.env.OPERATOR_ID_TOKEN??'',target,decision as 'APPROVED',reason).then(()=>console.log('Owner review recorded.')).catch(()=>{console.error('Owner review failed. Check operator authorization, target status and configuration.');process.exitCode=1;});}
