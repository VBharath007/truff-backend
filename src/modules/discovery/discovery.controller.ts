import {Controller,Get,Query,Req} from '@nestjs/common';
import type {Request} from 'express';
import {DiscoveryService} from './discovery.service';
import {DiscoveryQuery} from './dto';
@Controller('turfs') export class DiscoveryController{constructor(private readonly service:DiscoveryService){}@Get() search(@Query() q:DiscoveryQuery,@Req() req:Request){return this.service.search(q,req.ip??'unknown');}}
