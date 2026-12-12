import {Controller,Get,ServiceUnavailableException} from '@nestjs/common';
import {FirebaseProvider} from '../database/firebase.module';
@Controller('health') export class HealthController{
 constructor(private readonly fb:FirebaseProvider){}
 @Get('live') live(){return {data:{status:'ok'}};}
 @Get('ready') async ready(){
 if(this.fb.config.emulator){const {hosts,projectId}=this.fb.config;const urls=[`http://${hosts[0]}/v1/projects/${projectId}/databases/(default)/documents`,`http://${hosts[1]}/emulator/v1/projects/${projectId}/config`];const responses=await Promise.allSettled(urls.map(url=>fetch(url,{signal:AbortSignal.timeout(1500)})));if(responses.some(r=>r.status==='rejected'||!r.value.ok))throw new ServiceUnavailableException();}
 else{try{await Promise.all([this.fb.auth.listUsers(1),this.fb.db.collection('_health').doc('ready').get()]);}catch{throw new ServiceUnavailableException();}}
 return {data:{status:'ok'}};
 }
}
