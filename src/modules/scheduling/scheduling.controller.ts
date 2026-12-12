import {Body,Controller,Get,Headers,Param,Post,Put,Query,Req,UseGuards} from '@nestjs/common';
import {AuthGuard} from '../../common/guards/auth.guard';
import {ApprovedOwnerGuard} from '../../common/guards/owner.guard';
import type {ActorRequest} from '../../common/actor';
import {SchedulingService} from './scheduling.service';
import {ScheduleDto,PricingDto,QuoteDto} from './dto';
@Controller('owner/resources') @UseGuards(AuthGuard,ApprovedOwnerGuard)
export class ConfigurationController{
 constructor(private readonly service:SchedulingService){}
 @Get(':id/calendar') async calendar(@Req()r:ActorRequest,@Param('id')id:string,@Query('date')date:string,@Query('durationMinutes')duration:string){return{data:await this.service.ownerCalendar(r.actor,id,date,Number(duration))};}
 @Get(':id/schedule') async schedule(@Req() r:ActorRequest,@Param('id') id:string){return{data:await this.service.read(r.actor,id,'schedule')};}
 @Post(':id/schedule/preview') async preview(@Req()r:ActorRequest,@Param('id')id:string,@Body()d:ScheduleDto){return{data:await this.service.previewSchedule(r.actor,id,d)};}
 @Put(':id/schedule') async saveSchedule(@Req() r:ActorRequest,@Param('id') id:string,@Headers('idempotency-key') k:string,@Body() d:ScheduleDto){return{data:await this.service.saveSchedule(r.actor,id,k,d)};}
 @Get(':id/pricing') async pricing(@Req() r:ActorRequest,@Param('id') id:string){return{data:await this.service.read(r.actor,id,'pricing')};}
 @Put(':id/pricing') async savePricing(@Req() r:ActorRequest,@Param('id') id:string,@Headers('idempotency-key') k:string,@Body() d:PricingDto){return{data:await this.service.savePricing(r.actor,id,k,d)};}
}
@Controller('booking-quotes') @UseGuards(AuthGuard)
export class QuotesController{
 constructor(private readonly service:SchedulingService){}
 @Post() async quote(@Req() r:ActorRequest,@Headers('idempotency-key') k:string,@Body() d:QuoteDto){return{data:await this.service.createQuote(r.actor,k,d)};}
 @Post(':id/validate') async validate(@Req() r:ActorRequest,@Param('id') id:string){return{data:await this.service.validateQuote(r.actor,id)};}
}
@Controller('resources') export class AvailabilityController{
 constructor(private readonly service:SchedulingService){}
 @Get(':id/availability') async availability(@Param('id') id:string,@Query('date') d:string,@Query('durationMinutes') duration:string){return{data:await this.service.availability(id,d,Number(duration))};}
}
