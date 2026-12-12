import {Injectable} from '@nestjs/common';
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import type {Request,Response} from 'express';
import {FirebaseProvider} from '../../database/firebase.module';
import {AccountsRepository} from './accounts.repository';
import {DomainError} from '../../common/errors/domain-error';
import type {Actor} from '../../common/actor';
@Injectable()
export class AuthService{
 constructor(readonly fb:FirebaseProvider,readonly accounts:AccountsRepository){}
 private hash(value:string){return createHash('sha256').update(value).digest('hex');}
 cookieOptions(){return {httpOnly:true,secure:this.fb.config.isSecure,sameSite:'strict' as const,path:'/'};}
 origin(req:Request){const o=req.headers.origin;if(!o)return;const w=this.fb.config.webOrigin;const isMatch=o===w||(w.includes('localhost')&&o===w.replace('localhost','127.0.0.1'))||(w.includes('127.0.0.1')&&o===w.replace('127.0.0.1','localhost'));if(!isMatch)throw new DomainError(403,'FORBIDDEN','Request origin is not allowed.');}
 csrf(req:Request){this.origin(req);const a=req.cookies?.[this.fb.config.csrfName];const b=req.headers['x-csrf-token'];if(typeof a!=='string'||typeof b!=='string'||!/^[a-f0-9]{64}$/.test(a)||!/^[a-f0-9]{64}$/.test(b)||!timingSafeEqual(Buffer.from(a),Buffer.from(b)))throw new DomainError(403,'FORBIDDEN','Refresh the page and retry this request.');}
 async issueCsrf(req:Request,res:Response){this.origin(req);await this.accounts.throttle('csrf:'+req.ip,60);const token=randomBytes(32).toString('hex');res.cookie(this.fb.config.csrfName,token,{...this.cookieOptions(),maxAge:3600000});return {data:{csrfToken:token}};}
 async fromCredential(value:string,transport:'bearer'|'cookie'):Promise<Actor>{
 let decoded;
 try{decoded=transport==='bearer'?await this.fb.auth.verifyIdToken(value,true):await this.fb.auth.verifySessionCookie(value,true);}catch(e){const code=(e as {code?:string}).code??'';if(code.startsWith('auth/')&&!['auth/internal-error'].includes(code))throw new DomainError(401,'UNAUTHENTICATED','Sign in again to continue.');throw e;}
 if(transport==='cookie'&&await this.accounts.sessionRevoked(this.hash(value)))throw new DomainError(401,'UNAUTHENTICATED','Session ended. Sign in again.');
 const user=await this.fb.auth.getUser(decoded.uid);
 if(user.disabled)throw new DomainError(403,'FORBIDDEN','Account is unavailable.');
 const record=await this.accounts.account(user);
 if(record.status!=='ACTIVE')throw new DomainError(403,'FORBIDDEN','Account is unavailable.');
 const owner=await this.accounts.owner(user.uid);const approved=owner?.status==='APPROVED'&&owner?.uid===user.uid;
 return {uid:user.uid,name:record.name,emailVerified:user.emailVerified,roles:approved?['CUSTOMER','OWNER']:['CUSTOMER'],...(approved?{ownerId:user.uid}:{}),transport,...(transport==='cookie'?{sessionHash:this.hash(value)}:{})};
 }
 async authenticate(req:Request){const header=req.headers.authorization;const cookie=req.cookies?.[this.fb.config.sessionName];if(header){if(cookie)throw new DomainError(400,'VALIDATION_ERROR','Use one authentication transport.');if(!/^Bearer [^ ]+$/.test(header))throw new DomainError(401,'UNAUTHENTICATED','Bearer token required.');return this.fromCredential(header.slice(7),'bearer');}
 if(!cookie)throw new DomainError(401,'UNAUTHENTICATED','Please sign in.');if(!['GET','HEAD','OPTIONS'].includes(req.method))this.csrf(req);return this.fromCredential(cookie,'cookie');}
 async session(req:Request,res:Response,idToken:string){this.csrf(req);await this.accounts.throttle('session:'+req.ip,20);const actor=await this.fromCredential(idToken,'bearer');const decoded=await this.fb.auth.verifyIdToken(idToken,true);const age=Date.now()/1000-decoded.auth_time;if(age>300||age< -60)throw new DomainError(401,'UNAUTHENTICATED','Please sign in again before starting a session.');
 const cookie=await this.fb.auth.createSessionCookie(idToken,{expiresIn:5*86400000});res.cookie(this.fb.config.sessionName,cookie,{...this.cookieOptions(),maxAge:5*86400000});return {data:{authenticated:true}};
 }
 async logout(req:Request,res:Response,actor:Actor){if(actor.transport==='cookie'){this.csrf(req);await this.accounts.revokeSession(actor.sessionHash!);}await this.fb.auth.revokeRefreshTokens(actor.uid);res.clearCookie(this.fb.config.sessionName,this.cookieOptions());res.clearCookie(this.fb.config.csrfName,this.cookieOptions());return {data:{ok:true}};}
 profile(a:Actor){return {id:a.uid,name:a.name,emailVerified:a.emailVerified,roles:a.roles,...(a.ownerId?{ownerId:a.ownerId}:{})};}
}
