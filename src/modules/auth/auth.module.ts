import {OwnersService} from '../owners/owners.service';
import {Module} from '@nestjs/common';
import {AuthService} from './auth.service';
import {AccountsRepository} from './accounts.repository';
import {AuthController} from './auth.controller';
import {OwnersController} from '../owners/owners.controller';
import {OwnersRepository} from '../owners/owners.repository';
import {AuthGuard} from '../../common/guards/auth.guard';
import {ApprovedOwnerGuard,VerifiedGuard} from '../../common/guards/owner.guard';
@Module({controllers:[AuthController,OwnersController],providers:[OwnersService,AuthService,AccountsRepository,OwnersRepository,AuthGuard,ApprovedOwnerGuard,VerifiedGuard],exports:[AuthService,AuthGuard,ApprovedOwnerGuard,VerifiedGuard,AccountsRepository]})
export class AuthModule{}
