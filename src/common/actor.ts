import type {Request} from 'express';
export type Actor={uid:string;name:string;emailVerified:boolean;roles:('CUSTOMER'|'OWNER')[];ownerId?:string;transport:'bearer'|'cookie';sessionHash?:string};
export type ActorRequest=Request&{actor:Actor};
