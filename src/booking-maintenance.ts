import 'reflect-metadata';
import {NestFactory} from '@nestjs/core';
import {FirebaseProvider} from './database/firebase.module';
import {AppModule} from './app.module';
import {MaintenanceService} from './jobs/maintenance.service';
async function run(){const app=await NestFactory.createApplicationContext(AppModule,{logger:false});try{console.log(JSON.stringify(await app.get(MaintenanceService).run()));}finally{try{await app.close();}finally{await app.get(FirebaseProvider).db.terminate();}}}
if(require.main===module)run().catch(()=>{console.error('Booking maintenance failed. Verify trusted server configuration.');process.exitCode=1;});
