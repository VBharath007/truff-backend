import { IsString, Length, Matches } from 'class-validator';
export class SessionDto {@IsString() @Length(1,10000) idToken!:string;}
export class ProfileDto {@IsString() @Length(1,120) @Matches(/\S/) name!:string;}
export class ApplicationDto {
 @IsString() @Length(1,160) @Matches(/\S/) businessName!:string;
 @IsString() @Length(1,120) @Matches(/\S/) contactName!:string;
 @IsString() @Matches(/^\+?[0-9]{8,15}$/) contactPhone!:string;
 @IsString() @Length(1,100) @Matches(/\S/) city!:string;
}
export class VersionDto { @IsString() @Length(1,128) unused?:string; }
