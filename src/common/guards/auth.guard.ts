import {CanActivate,ExecutionContext,Injectable} from '@nestjs/common';
import {AuthService} from '../../modules/auth/auth.service';
@Injectable() export class AuthGuard implements CanActivate{constructor(private readonly auth:AuthService){}async canActivate(ctx:ExecutionContext){const req=ctx.switchToHttp().getRequest();req.actor=await this.auth.authenticate(req);return true;}}
