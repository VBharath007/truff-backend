import {Controller,Get,Patch,Param,Query,Req,UseGuards} from '@nestjs/common';
import {AuthGuard} from '../../common/guards/auth.guard';
import {NotificationsService} from './notifications.service';
@Controller('me/notifications') @UseGuards(AuthGuard) export class NotificationsController{
 constructor(readonly service:NotificationsService){}
 @Get() list(@Req()req:any,@Query('cursor')cursor?:string,@Query('limit')limit?:string){return this.service.list(req.actor,cursor,limit===undefined?20:Number(limit));}
 @Patch(':id/read')async read(@Req()req:any,@Param('id')id:string){return{data:await this.service.read(req.actor,id)};}
}
