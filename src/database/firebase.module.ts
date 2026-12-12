import { Global, Injectable, Module } from '@nestjs/common';
import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { environment } from '../config/environment';

@Injectable()
export class FirebaseProvider {
  readonly config = environment();
  readonly app: App;
  readonly auth: Auth;
  readonly db: Firestore;
  readonly hasCredentials: boolean;

  constructor() {
    if (this.config.emulator) {
      process.env.FIREBASE_AUTH_EMULATOR_HOST = this.config.hosts[1];
      process.env.FIRESTORE_EMULATOR_HOST = this.config.hosts[0];
    }

    let hasCreds = false;
    if (getApps().length > 0) {
      this.app = getApps()[0]!;
      hasCreds = Boolean(
        process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
          process.env.GOOGLE_APPLICATION_CREDENTIALS,
      );
    } else if (this.config.emulator) {
      this.app = initializeApp({ projectId: this.config.projectId });
      hasCreds = true;
    } else {
      const saJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
      if (saJson && saJson.trim().startsWith('{')) {
        const parsed = JSON.parse(saJson) as ServiceAccount;
        this.app = initializeApp({
          projectId: this.config.projectId,
          credential: cert(parsed),
        });
        hasCreds = true;
      } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
        this.app = initializeApp({
          projectId: this.config.projectId,
          credential: applicationDefault(),
        });
        hasCreds = true;
      } else {
        this.app = initializeApp({ projectId: this.config.projectId });
      }
    }

    this.hasCredentials = hasCreds;
    this.auth = getAuth(this.app);
    this.db = getFirestore(this.app);
  }
}

@Global()
@Module({ providers: [FirebaseProvider], exports: [FirebaseProvider] })
export class FirebaseModule {}
