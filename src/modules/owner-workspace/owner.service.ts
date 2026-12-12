import {Injectable} from '@nestjs/common';
import type {Actor} from '../../common/actor';
import {OwnerWorkspaceRepository} from './owner.repository';
import {localDate,instant,DAY,date,problem} from '../scheduling/engine';
@Injectable() export class OwnerWorkspaceService{
 constructor(readonly repo:OwnerWorkspaceRepository){}
 async overview(a:Actor,day=localDate(Date.now())){if(typeof day!=='string')problem(400,'VALIDATION_ERROR','A single date is required.');date(day);const now=Date.now(),begin=instant(day,0),end=begin+7*DAY,startAt=new Date(begin).toISOString(),endAt=new Date(end).toISOString(),rows=await this.repo.snapshot(a,startAt,endAt);const counts:Record<string,number>={PENDING_OWNER:0,CONFIRMED:0,REJECTED:0,EXPIRED:0,CANCELLED:0,COMPLETED:0};let scheduledValuePaise=0;for(const b of rows.bookings as any[]){const status=b.status==='PENDING_OWNER'&&Date.parse(b.expiresAt)<=now?'EXPIRED':b.status==='CONFIRMED'&&Date.parse(b.endAt)<=now?'COMPLETED':b.status;if(status in counts)counts[status]++;if(status==='CONFIRMED')scheduledValuePaise+=b.totalPaise;}return{localDate:day,startAt,endAt,generatedAt:new Date(now).toISOString(),counts,scheduledValuePaise,currency:'INR',venueCount:rows.venues.length,publishedDraftCount:rows.venues.filter((v:any)=>v.status==='PUBLISHED').length};}
}
