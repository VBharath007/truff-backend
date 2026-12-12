import {Injectable} from '@nestjs/common';
import {OwnersRepository} from './owners.repository';
import {AccountsRepository} from '../auth/accounts.repository';
import {DomainError} from '../../common/errors/domain-error';
import type {Actor} from '../../common/actor';
import {ApplicationDto} from '../auth/dto';
@Injectable() export class OwnersService{
 constructor(private readonly owners:OwnersRepository,private readonly accounts:AccountsRepository){}
 async apply(actor:Actor,key:string,input:ApplicationDto){if(!key||key.length<16||key.length>128)throw new DomainError(400,'VALIDATION_ERROR','A valid Idempotency-Key is required.');await this.accounts.throttle('application:'+actor.uid,5);return this.owners.apply(actor.uid,input,key);}
 mine(actor:Actor){return this.owners.mine(actor.uid);}
 turfs(actor:Actor){return this.accounts.ownerTurfs(actor);}
 async submit(actor:Actor,id:string){await this.accounts.ownedTurf(actor,id);throw new DomainError(503,'DEPENDENCY_UNAVAILABLE','Publication workflow arrives in Phase 04. Nothing was submitted.');}
}
