import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { FirebaseProvider } from '../database/firebase.module';

@Controller()
export class RootStatusController {
  @Get()
  root() {
    return {
      status: 'ok',
      service: '@turf/api',
      endpoints: ['/api/v1/health/live', '/api/v1/turf-sync'],
    };
  }
}

@Controller('health')
export class HealthController {
  constructor(private readonly fb: FirebaseProvider) {}

  @Get('live')
  live() {
    return { data: { status: 'ok' } };
  }

  @Get('ready')
  async ready() {
    if (this.fb.config.emulator) {
      const { hosts, projectId } = this.fb.config;
      const urls = [
        `http://${hosts[0]}/v1/projects/${projectId}/databases/(default)/documents`,
        `http://${hosts[1]}/emulator/v1/projects/${projectId}/config`,
      ];
      const responses = await Promise.allSettled(
        urls.map((url) => fetch(url, { signal: AbortSignal.timeout(1500) })),
      );
      if (responses.some((r) => r.status === 'rejected' || !r.value.ok)) {
        throw new ServiceUnavailableException();
      }
    } else if (this.fb.hasCredentials) {
      try {
        await Promise.all([
          this.fb.auth.listUsers(1),
          this.fb.db.collection('_health').doc('ready').get(),
        ]);
      } catch {
        throw new ServiceUnavailableException();
      }
    } else {
      const res = await fetch(
        `https://firestore.googleapis.com/v1/projects/${this.fb.config.projectId}/databases/(default)/documents/turfs?pageSize=1`,
      );
      if (!res.ok) throw new ServiceUnavailableException();
    }
    return { data: { status: 'ok' } };
  }
}
