import {Module} from '@nestjs/common';
import {AuthModule} from '../auth/auth.module';
import {SchedulingModule} from '../scheduling/scheduling.module';
import {BookingsRepository} from './bookings.repository';
import {BookingsService} from './bookings.service';
import {BookingsController,OwnerBookingsController} from './bookings.controller';
@Module({imports:[AuthModule,SchedulingModule],providers:[BookingsRepository,BookingsService],controllers:[BookingsController,OwnerBookingsController],exports:[BookingsService]}) export class BookingsModule{}
