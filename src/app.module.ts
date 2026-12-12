import { Module } from '@nestjs/common';
import { HealthController, RootStatusController } from './health/health.controller';
import { FirebaseModule } from './database/firebase.module';
import { AuthModule } from './modules/auth/auth.module';
import { TurfsModule } from './modules/turfs/turfs.module';
import { SchedulingModule } from './modules/scheduling/scheduling.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { DiscoveryModule } from './modules/discovery/discovery.module';
import { OwnerWorkspaceModule } from './modules/owner-workspace/owner.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { TurfSyncModule } from './modules/turf-sync/turf-sync.module';

@Module({
  imports: [
    RealtimeModule,
    NotificationsModule,
    OwnerWorkspaceModule,
    FirebaseModule,
    AuthModule,
    TurfsModule,
    SchedulingModule,
    BookingsModule,
    DiscoveryModule,
    TurfSyncModule,
  ],
  controllers: [HealthController, RootStatusController],
})
export class AppModule {}
