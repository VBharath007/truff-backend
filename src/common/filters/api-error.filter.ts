import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DomainError } from '../errors/domain-error';
@Catch()
export class ApiErrorFilter implements ExceptionFilter {
 catch(exception:unknown,host:ArgumentsHost){
 const status=exception instanceof HttpException?exception.getStatus():(exception as {type?:string})?.type==='entity.too.large'?413:503;
 const codes:Record<number,string>={400:'VALIDATION_ERROR',413:'VALIDATION_ERROR',401:'UNAUTHENTICATED',403:'FORBIDDEN',404:'NOT_FOUND',409:'CONFLICT',422:'POLICY_VIOLATION',429:'RATE_LIMITED',503:'DEPENDENCY_UNAVAILABLE'};
 const detail=exception instanceof DomainError?exception.getResponse() as {code:string;message:string}:null;
 const messages:Record<number,string>={400:'Please check the submitted fields.',413:'Image exceeds the 10 MB upload limit.',401:'Sign in again to continue.',403:'You do not have access to this action.',404:'Not found.',409:'This record has changed.',429:'Too many attempts. Try again later.',503:'Service temporarily unavailable. Try again.'};
 const requestId=randomUUID();host.switchToHttp().getResponse().status(status).setHeader('X-Request-Id',requestId).json({error:{code:detail?.code??codes[status]??'INTERNAL_ERROR',message:detail?.message??messages[status]??'Request failed.',requestId}});
 }
}
