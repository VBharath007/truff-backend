import {Module} from '@nestjs/common';
import {AuthModule} from '../auth/auth.module';
import {SchedulingModule} from '../scheduling/scheduling.module';
import {RealtimeController} from './realtime.controller';
import {RealtimeService} from './realtime.service';
import {RealtimeRepository} from './realtime.repository';
@Module({imports:[AuthModule,SchedulingModule],controllers:[RealtimeController],providers:[RealtimeService,RealtimeRepository]})export class RealtimeModule{}
