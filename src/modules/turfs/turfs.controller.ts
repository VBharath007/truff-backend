import {Body,Controller,Delete,Get,Headers,Param,Patch,Post,Query,Req,UseGuards} from '@nestjs/common';
import type {ActorRequest} from '../../common/actor';
import {AuthGuard} from '../../common/guards/auth.guard';
import {ApprovedOwnerGuard} from '../../common/guards/owner.guard';
import {CreateVenueDto,UpdateVenueDto,VersionDto,ResourceDto,UpdateResourceDto,UploadDto,AttachDto,GalleryDto} from './dto';
import {TurfsService} from './turfs.service';
import {UploadsService} from './uploads.service';
import {fail} from './turfs.repository';
function ownView(v:any){const {id,ownerId,slug,name,status,version,address,coordinates,sports,facilities,description,contactPhone,coverImageId}=v;return {id,ownerId,slug,name,status,version,address,coordinates,sports,facilities,description,contactPhone,coverImageId,images:(v.images??[]).map(({publicId,assetId,...image}:any)=>image)};}
function courtView(v:any){const{ownerId,...rest}=v;return rest;}
@Controller('owner') @UseGuards(AuthGuard,ApprovedOwnerGuard)
export class TurfsController{
 constructor(private readonly service:TurfsService,private readonly uploads:UploadsService){}
 @Get('turfs') async list(@Req() r:ActorRequest){return {data:(await this.service.list(r.actor)).map(ownView),meta:{limit:100}};}
 @Post('turfs') async create(@Req() r:ActorRequest,@Headers('idempotency-key') k:string,@Body() d:CreateVenueDto){return {data:ownView(await this.service.create(r.actor,k,d))};}
 @Get('turfs/:id') async get(@Req() r:ActorRequest,@Param('id') id:string){return {data:ownView(await this.service.get(r.actor,id))};}
 @Patch('turfs/:id') async update(@Req() r:ActorRequest,@Param('id') id:string,@Headers('idempotency-key') k:string,@Body() d:UpdateVenueDto){return {data:ownView(await this.service.update(r.actor,id,k,d))};}
 @Post('turfs/:id/submit') async submit(@Req() r:ActorRequest,@Param('id') id:string,@Headers('idempotency-key') k:string,@Body() d:VersionDto){return {data:ownView(await this.service.submit(r.actor,id,k,d.expectedVersion))};}
 @Get('turfs/:id/resources') async resources(@Req() r:ActorRequest,@Param('id') id:string){return {data:(await this.service.resources(r.actor,id)).map(courtView),meta:{limit:20}};}
 @Post('turfs/:id/resources') async resource(@Req() r:ActorRequest,@Param('id') id:string,@Headers('idempotency-key') k:string,@Body() d:ResourceDto){return {data:courtView(await this.service.createResource(r.actor,id,k,d))};}
 @Patch('resources/:id') async editResource(@Req() r:ActorRequest,@Param('id') id:string,@Headers('idempotency-key') k:string,@Body() d:UpdateResourceDto){return {data:courtView(await this.service.updateResource(r.actor,id,k,d))};}
 @Post('uploads/signature') async signature(@Req() r:ActorRequest,@Body() d:UploadDto){await this.service.get(r.actor,d.turfId);return {data:await this.uploads.authorize(r.actor,d)};}
 @Post('uploads/:id/content') async content(@Req() r:ActorRequest,@Param('id') id:string,@Headers('x-upload-token') token:string,@Headers('content-type') type:string){return {data:await this.uploads.upload(r.actor,id,token,type,r.body)};}
 @Post('turfs/:id/images') async attach(@Req() r:ActorRequest,@Param('id') id:string,@Headers('idempotency-key') k:string,@Body() d:AttachDto){await this.service.get(r.actor,id);return {data:ownView(await this.uploads.attach(r.actor,id,k,d))};}
 @Patch('turfs/:id/images') async gallery(@Req() r:ActorRequest,@Param('id') id:string,@Headers('idempotency-key') k:string,@Body() d:GalleryDto){return {data:ownView(await this.service.gallery(r.actor,id,k,d))};}
 @Delete('turfs/:id/images/:imageId') async remove(@Req() r:ActorRequest,@Param('id') id:string,@Param('imageId') imageId:string,@Headers('idempotency-key') k:string,@Query('expectedVersion') version:string){const n=Number(version);if(!Number.isInteger(n)||n<1)fail(400,'VALIDATION_ERROR','expectedVersion is required.');return {data:ownView(await this.service.removeImage(r.actor,id,imageId,k,n))};}
}
@Controller('turfs') export class PublicTurfsController{
 constructor(private readonly service:TurfsService){}
 @Get(':slug') async detail(@Param('slug') slug:string){return {data:await this.service.publicDetail(slug)};}
}
