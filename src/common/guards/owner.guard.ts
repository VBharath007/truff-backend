import {CanActivate,ExecutionContext,Injectable} from '@nestjs/common';
import {DomainError} from '../errors/domain-error';
@Injectable() export class ApprovedOwnerGuard implements CanActivate{canActivate(ctx:ExecutionContext){const a=ctx.switchToHttp().getRequest().actor;if(!a?.emailVerified||!a?.ownerId||!a.roles.includes('OWNER'))throw new DomainError(403,'FORBIDDEN','An approved owner account with verified email is required.');return true;}}
@Injectable() export class VerifiedGuard implements CanActivate{canActivate(ctx:ExecutionContext){if(!ctx.switchToHttp().getRequest().actor?.emailVerified)throw new DomainError(403,'FORBIDDEN','Verify your email address to continue.');return true;}}
