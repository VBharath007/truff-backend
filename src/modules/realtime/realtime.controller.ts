import {Controller,Get,Req,Res} from '@nestjs/common';
import type {Request,Response} from 'express';
import {AuthService} from '../auth/auth.service';
import {RealtimeService,parseScope} from './realtime.service';
@Controller('events') export class RealtimeController{
 constructor(readonly service:RealtimeService,readonly auth:AuthService){}
 @Get() async events(@Req()req:Request,@Res()res:Response){const scope=parseScope(req.query),reauth=()=>scope.scope==='availability'?Promise.resolve(undefined):this.auth.authenticate(req),actor=await reauth(),lease=await this.service.prepare(scope,actor,req.ip??'unknown');if(res.destroyed){await this.service.repo.release(lease.key,lease.id);return;}res.status(200).set({'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no','Connection':'keep-alive'});res.flushHeaders();const stop=this.service.start(scope,actor,lease,(event,data,id)=>res.write(`${id?'id: '+id+'\n':''}event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),()=>res.end(),reauth);res.on('close',stop);}
}
