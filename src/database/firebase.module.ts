import { Global, Injectable, Module } from '@nestjs/common';
import { initializeApp, applicationDefault, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { environment } from '../config/environment';
@Injectable()
export class FirebaseProvider {
 readonly config=environment();
 readonly app;
 readonly auth;
 readonly db;
 constructor(){
  if(this.config.emulator){process.env.FIREBASE_AUTH_EMULATOR_HOST=this.config.hosts[1];process.env.FIRESTORE_EMULATOR_HOST=this.config.hosts[0];}
  this.app=getApps()[0]??initializeApp({projectId:this.config.projectId,...(this.config.emulator?{}:{credential:applicationDefault()})});
  this.auth=getAuth(this.app);this.db=getFirestore(this.app);
 }
}
@Global()
@Module({providers:[FirebaseProvider],exports:[FirebaseProvider]})
export class FirebaseModule{}
