import { Controller, Get, Post, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
import { TurfSyncService } from './turf-sync.service';

@Controller('turf-sync')
export class TurfSyncController {
  constructor(private readonly syncService: TurfSyncService) {}

  @Get()
  async getSyncState(
    @Query('ownerId') ownerId?: string,
    @Query('ownerEmail') ownerEmail?: string,
  ) {
    const data = await this.syncService.getState({ ownerId, ownerEmail });
    return { success: true, data, ...data };
  }

  @Post()
  async postSyncAction(@Req() req: Request) {
    const body = (req.body || {}) as {
      action?: string;
      payload?: Record<string, any>;
    };
    const action = String(body.action || '');
    const payload = (body.payload || {}) as Record<string, any>;
    return this.syncService.handleAction(action, payload);
  }
}
