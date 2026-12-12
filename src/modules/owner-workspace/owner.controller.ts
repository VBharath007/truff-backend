import {Controller,Get,Query,Req,UseGuards} from '@nestjs/common';
import {AuthGuard} from '../../common/guards/auth.guard';import {ApprovedOwnerGuard} from '../../common/guards/owner.guard';import type {ActorRequest} from '../../common/actor';import {OwnerWorkspaceService} from './owner.service';
@Controller('owner') @UseGuards(AuthGuard,ApprovedOwnerGuard) export class OwnerWorkspaceController{constructor(readonly service:OwnerWorkspaceService){}@Get('overview') async overview(@Req()r:ActorRequest,@Query('date')date?:string){return{data:await this.service.overview(r.actor,date)};}}
