import {Injectable} from '@nestjs/common';
import type {Actor} from '../../common/actor';
import {problem} from '../scheduling/engine';
import {NotificationsRepository} from './notifications.repository';
@Injectable()export class NotificationsService{
 constructor(readonly repo:NotificationsRepository){}
 list(a:Actor,cursor?:string,limit=20){if(!Number.isInteger(limit)||limit<1||limit>50)problem(400,'VALIDATION_ERROR','Limit must be 1–50.');return this.repo.list(a,cursor,limit);}
 read(a:Actor,id:string){return this.repo.read(a,id);}
}
