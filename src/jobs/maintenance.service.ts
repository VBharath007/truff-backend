import {Injectable} from '@nestjs/common';
import {randomUUID} from 'node:crypto';
import {MaintenanceRepository} from './maintenance.repository';
import {BookingsService} from '../modules/bookings/bookings.service';
@Injectable()export class MaintenanceService{
 constructor(readonly repo:MaintenanceRepository,readonly bookings:BookingsService){}
 async run(){const token=randomUUID();if(!await this.repo.lease('booking-maintenance',token,300))return{skipped:true,settled:0,delivered:0};let settled=0,delivered=0;try{for(let n=0;n<5;n++){if(!await this.repo.lease('booking-maintenance',token,300))break;const result=await this.bookings.sweep();settled+=result.settled;delivered+=await this.repo.outbox();if(!result.settled)break;}return{skipped:false,settled,delivered};}finally{await this.repo.release('booking-maintenance',token);}}
}
