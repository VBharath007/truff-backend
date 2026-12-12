import {Module} from '@nestjs/common';
import {AuthModule} from '../auth/auth.module';
import {TurfsRepository} from '../turfs/turfs.repository';
import {SchedulingRepository} from './scheduling.repository';
import {SchedulingService} from './scheduling.service';
import {ConfigurationController,QuotesController,AvailabilityController} from './scheduling.controller';
@Module({imports:[AuthModule],providers:[TurfsRepository,SchedulingRepository,SchedulingService],controllers:[ConfigurationController,QuotesController,AvailabilityController],exports:[SchedulingService,SchedulingRepository]}) export class SchedulingModule{}
