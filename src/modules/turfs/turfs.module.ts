import {Module} from '@nestjs/common';
import {AuthModule} from '../auth/auth.module';
import {TurfsRepository} from './turfs.repository';
import {TurfsService} from './turfs.service';
import {UploadsService} from './uploads.service';
import {CloudinaryProvider} from './cloudinary.provider';
import {TurfsController,PublicTurfsController} from './turfs.controller';
@Module({imports:[AuthModule],providers:[TurfsRepository,TurfsService,UploadsService,CloudinaryProvider],controllers:[TurfsController,PublicTurfsController]}) export class TurfsModule{}
