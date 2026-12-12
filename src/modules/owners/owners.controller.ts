import {OwnersService} from './owners.service';
import {Body,Controller,Get,Headers,Param,Post,Req,UseGuards} from '@nestjs/common';
import {AuthGuard} from '../../common/guards/auth.guard';
import {ApprovedOwnerGuard,VerifiedGuard} from '../../common/guards/owner.guard';
import {DomainError} from '../../common/errors/domain-error';
import type {ActorRequest} from '../../common/actor';
import {OwnersRepository} from './owners.repository';
import {AccountsRepository} from '../auth/accounts.repository';
import {ApplicationDto} from '../auth/dto';
@Controller() @UseGuards(AuthGuard)
export class OwnersController{
 constructor(private readonly owners:OwnersService){}
 @Post('owner-applications') @UseGuards(VerifiedGuard) async apply(@Req() req:ActorRequest,@Headers('idempotency-key') key:string,@Body() input:ApplicationDto){return {data:await this.owners.apply(req.actor,key,input)};}
 @Get('owner-applications/me') mine(@Req() req:ActorRequest){return this.owners.mine(req.actor).then(data=>({data}));}
}
