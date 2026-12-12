import { Module } from '@nestjs/common';
import { TurfSyncController } from './turf-sync.controller';
import { TurfSyncService } from './turf-sync.service';

@Module({
  controllers: [TurfSyncController],
  providers: [TurfSyncService],
  exports: [TurfSyncService],
})
export class TurfSyncModule {}
