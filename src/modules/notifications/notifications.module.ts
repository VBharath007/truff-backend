import {MaintenanceRepository} from '../../jobs/maintenance.repository';
import {NotificationsService} from './notifications.service';
import {Module} from '@nestjs/common';
import {AuthModule} from '../auth/auth.module';
import {BookingsModule} from '../bookings/bookings.module';
import {NotificationsRepository} from './notifications.repository';
import {NotificationsController} from './notifications.controller';
import {MaintenanceService} from '../../jobs/maintenance.service';
@Module({imports:[AuthModule,BookingsModule],controllers:[NotificationsController],providers:[NotificationsRepository,NotificationsService,MaintenanceRepository,MaintenanceService],exports:[MaintenanceService]})export class NotificationsModule{}
