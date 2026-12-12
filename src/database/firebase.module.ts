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

  constructor() {
    if (this.config.emulator) {
      process.env.FIREBASE_AUTH_EMULATOR_HOST = this.config.hosts[1];
      process.env.FIRESTORE_EMULATOR_HOST = this.config.hosts[0];
    }

    if (getApps().length > 0) {
      this.app = getApps()[0]!;
    } else if (this.config.emulator) {
      this.app = initializeApp({ projectId: this.config.projectId });
    } else {
      const saJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
      if (saJson && saJson.trim().startsWith('{')) {
        const parsed = JSON.parse(saJson) as ServiceAccount;
        this.app = initializeApp({
          projectId: this.config.projectId,
          credential: cert(parsed),
        });
      } else {
        try {
          this.app = initializeApp({
            projectId: this.config.projectId,
            credential: applicationDefault(),
          });
        } catch {
          this.app = initializeApp({ projectId: this.config.projectId });
        }
      }
    }

    this.auth = getAuth(this.app);
    this.db = getFirestore(this.app);
  }
}

@Global()
@Module({ providers: [FirebaseProvider], exports: [FirebaseProvider] })
export class FirebaseModule {}
