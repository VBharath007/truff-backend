import {IsInt,IsString,Length,Matches,Min,ValidateIf,IsISO8601} from 'class-validator';
export class RequestDto{@IsString() @Matches(/^[a-zA-Z0-9_-]{1,128}$/) quoteId!:string;@ValidateIf((_,v)=>v!==undefined) @IsString() @Length(0,1000) customerNote?:string;}
export class WalkInDto{@IsString() @Matches(/^[a-zA-Z0-9_-]{1,128}$/) quoteId!:string;@IsString() @Length(1,120) @Matches(/\S/) customerName!:string;@ValidateIf((_,v)=>v!==undefined) @IsString() @Matches(/^\+?[0-9]{8,15}$/) customerPhone?:string;}
export class VersionDto{@IsInt() @Min(1) expectedVersion!:number;}
export class ReasonDto extends VersionDto{@IsString() @Length(1,1000) @Matches(/\S/) reason!:string;}
export class BlockDto{@IsISO8601({strict:true}) @Matches(/Z$/) startAt!:string;@IsISO8601({strict:true}) @Matches(/Z$/) endAt!:string;@IsString() @Length(1,1000) @Matches(/\S/) reason!:string;}
