import {Module} from '@nestjs/common';
import {DiscoveryRepository} from './discovery.repository';import {DiscoveryService} from './discovery.service';import {DiscoveryController} from './discovery.controller';
@Module({providers:[DiscoveryRepository,DiscoveryService],controllers:[DiscoveryController]}) export class DiscoveryModule{}
