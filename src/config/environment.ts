export function environment(env = process.env) {
 const mode = env.APP_ENV ?? 'emulator';
 if (!['emulator','staging','production'].includes(mode)) throw new Error('Invalid APP_ENV');
 const emulator = mode === 'emulator';
 if(env.NODE_ENV==='production'&&emulator)throw new Error('Production runtime must not use emulator mode');
 const projectId = env.FIREBASE_PROJECT_ID ?? (emulator ? 'demo-turf-arena' : '');
 if (!projectId || (emulator && !projectId.startsWith('demo-')) || (!emulator && projectId.startsWith('demo-'))) throw new Error('Invalid project for environment');
 const hosts = [env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080', env.FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9099'];
 if (emulator) {for (const host of hosts) if (!/^(127\.0\.0\.1|localhost):[0-9]{2,5}$/.test(host)) throw new Error('Loopback emulator host required');}
 else if (env.FIRESTORE_EMULATOR_HOST || env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error('Emulator bypass forbidden outside emulator mode');
 const port=Number(env.API_PORT ?? 4000);
 if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Invalid API_PORT');
 const webOrigin=env.WEB_ORIGIN ?? (emulator?'http://localhost:3000':'');
 const isLocal=/^http:\/\/(localhost|127\.0\.0\.1):[0-9]+$/.test(webOrigin);
 if(emulator ? !isLocal : (!isLocal && !/^https:\/\/[a-zA-Z0-9.-]+(?::[0-9]+)?$/.test(webOrigin)))throw new Error('Exact WEB_ORIGIN required');
 const isSecure=!isLocal;
 return {mode,emulator,projectId,hosts,port,webOrigin,isSecure,sessionName:isSecure?'__Host-ta_session':'ta_session_dev',csrfName:isSecure?'__Host-ta_csrf':'ta_csrf_dev'};
}
