import {Body,Controller,Delete,Get,Headers,Param,Post,Query,Req,UseGuards} from '@nestjs/common';
import {AuthGuard} from '../../common/guards/auth.guard';
import {ApprovedOwnerGuard,VerifiedGuard} from '../../common/guards/owner.guard';
import type {ActorRequest} from '../../common/actor';
import {BookingsService} from './bookings.service';
import {RequestDto,WalkInDto,ReasonDto,VersionDto,BlockDto} from './dto';
import {problem} from '../scheduling/engine';
@Controller() @UseGuards(AuthGuard)
export class BookingsController{
 constructor(private readonly service:BookingsService){}
 @Post('booking-requests') @UseGuards(VerifiedGuard) async request(@Req() r:ActorRequest,@Headers('idempotency-key') key:string,@Body() d:RequestDto){return{data:await this.service.create(r.actor,key,d)};}
 @Get('me/bookings') list(@Req() r:ActorRequest,@Query('cursor') cursor?:string,@Query('limit') limit?:string,@Query('status') status?:string){return this.service.list(r.actor,false,cursor,limit?Number(limit):20,status);}
 @Get('bookings/:id') async get(@Req() r:ActorRequest,@Param('id') id:string){return{data:await this.service.get(r.actor,id)};}
 @Post('bookings/:id/cancel') async cancel(@Req() r:ActorRequest,@Param('id') id:string,@Headers('idempotency-key') key:string,@Body() d:ReasonDto){return{data:await this.service.transition(r.actor,id,key,d,'cancel')};}
}
@Controller('owner') @UseGuards(AuthGuard,ApprovedOwnerGuard)
export class OwnerBookingsController{
 constructor(private readonly service:BookingsService){}
 @Get('bookings') list(@Req() r:ActorRequest,@Query('cursor') cursor?:string,@Query('limit') limit?:string,@Query('status') status?:string){return this.service.list(r.actor,true,cursor,limit?Number(limit):20,status);}
 @Post('bookings/walk-in') async walk(@Req() r:ActorRequest,@Headers('idempotency-key') key:string,@Body() d:WalkInDto){return{data:await this.service.create(r.actor,key,d,true)};}
 @Post('bookings/:id/accept') async accept(@Req() r:ActorRequest,@Param('id') id:string,@Headers('idempotency-key') key:string,@Body() d:VersionDto){return{data:await this.service.transition(r.actor,id,key,d,'accept')};}
 @Post('bookings/:id/reject') async reject(@Req() r:ActorRequest,@Param('id') id:string,@Headers('idempotency-key') key:string,@Body() d:ReasonDto){return{data:await this.service.transition(r.actor,id,key,d,'reject')};}
 @Get('resources/:id/blocks') async blocks(@Req() r:ActorRequest,@Param('id') id:string){return{data:await this.service.blocks(r.actor,id),meta:{limit:100}};}
 @Post('resources/:id/blocks') async block(@Req() r:ActorRequest,@Param('id') id:string,@Headers('idempotency-key') key:string,@Body() d:BlockDto){return{data:await this.service.block(r.actor,id,key,d)};}
 @Delete('blocks/:id') async unblock(@Req() r:ActorRequest,@Param('id') id:string,@Headers('idempotency-key') key:string,@Query('expectedVersion') version:string){const n=Number(version);if(!Number.isInteger(n)||n<1)problem(400,'VALIDATION_ERROR','expectedVersion is required.');return{data:await this.service.unblock(r.actor,id,key,n)};}
}
