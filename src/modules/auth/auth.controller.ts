import {Body,Controller,Delete,HttpCode,Get,Patch,Post,Req,Res,UseGuards} from '@nestjs/common';
import type {Request,Response} from 'express';
import type {ActorRequest} from '../../common/actor';
import {AuthService} from './auth.service';
import {SessionDto,ProfileDto} from './dto';
import {AuthGuard} from '../../common/guards/auth.guard';
@Controller() export class AuthController{
 constructor(private readonly auth:AuthService){}
 @Get('auth/csrf') csrf(@Req() req:Request,@Res({passthrough:true}) res:Response){return this.auth.issueCsrf(req,res);}
 @Post('auth/session') @HttpCode(200) session(@Req() req:Request,@Res({passthrough:true}) res:Response,@Body() dto:SessionDto){return this.auth.session(req,res,dto.idToken);}
 @Delete('auth/session') @UseGuards(AuthGuard) logout(@Req() req:ActorRequest,@Res({passthrough:true}) res:Response){return this.auth.logout(req,res,req.actor);}
 @Get('me') @UseGuards(AuthGuard) me(@Req() req:ActorRequest){return {data:this.auth.profile(req.actor)};}
 @Patch('me') @UseGuards(AuthGuard) async profile(@Req() req:ActorRequest,@Body() dto:ProfileDto){await this.auth.accounts.updateName(req.actor.uid,dto.name);return {data:{...this.auth.profile(req.actor),name:dto.name.trim()}};}
}
