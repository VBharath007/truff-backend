import {ArrayMaxSize,ArrayMinSize,ArrayUnique,IsArray,IsBoolean,IsIn,IsInt,IsNumber,IsOptional,IsDefined,ValidateIf,IsString,Length,Matches,Max,Min,ValidateNested} from 'class-validator';
import {Type} from 'class-transformer';
export class AddressDto{
 @IsString() @Length(1,200) @Matches(/\S/) line1!:string;
 @IsString() @Length(1,100) @Matches(/\S/) area!:string;
 @IsString() @Length(1,100) @Matches(/\S/) city!:string;
 @IsString() @Length(1,100) @Matches(/\S/) state!:string;
 @IsString() @Matches(/^[0-9]{6}$/) postalCode!:string;
}
export class CoordinatesDto{@IsNumber() @Min(-90) @Max(90) lat!:number;@IsNumber() @Min(-180) @Max(180) lng!:number;}
export class CreateVenueDto{
 @IsString() @Length(1,160) @Matches(/\S/) name!:string;
 @IsString() @Length(1,100) @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) slug!:string;
 @IsDefined() @ValidateNested() @Type(()=>AddressDto) address!:AddressDto;
 @IsDefined() @ValidateNested() @Type(()=>CoordinatesDto) coordinates!:CoordinatesDto;
 @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @ArrayUnique() @IsString({each:true}) @Length(1,60,{each:true}) sports!:string[];
 @IsArray() @ArrayMaxSize(20) @ArrayUnique() @IsString({each:true}) @Length(1,100,{each:true}) facilities!:string[];
 @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(0,5000) description?:string;
 @ValidateIf((_,v)=>v!==undefined) @IsString() @Matches(/^\+?[0-9]{8,15}$/) contactPhone?:string;
}
export class VersionDto{@IsInt() @Min(1) expectedVersion!:number;}
export class UpdateVenueDto extends VersionDto{
 @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(1,160) @Matches(/\S/) name?:string;
 @ValidateIf((_,v)=>v!==undefined) @ValidateNested() @Type(()=>AddressDto) address?:AddressDto;
 @ValidateIf((_,v)=>v!==undefined) @ValidateNested() @Type(()=>CoordinatesDto) coordinates?:CoordinatesDto;
 @ValidateIf((_,v)=>v!==undefined) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @ArrayUnique() @IsString({each:true}) @Length(1,60,{each:true}) sports?:string[];
 @ValidateIf((_,v)=>v!==undefined) @IsArray() @ArrayMaxSize(20) @ArrayUnique() @IsString({each:true}) @Length(1,100,{each:true}) facilities?:string[];
 @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(0,5000) description?:string;
 @ValidateIf((_,v)=>v!==undefined) @IsString() @Matches(/^\+?[0-9]{8,15}$/) contactPhone?:string;
 @ValidateIf((_,v)=>v!==undefined) @IsBoolean() archive?:boolean;
}
export class ResourceDto{
 @IsString() @Length(1,100) @Matches(/\S/) name!:string;
 @IsString() @Length(1,60) sport!:string;
 @IsArray() @ArrayMinSize(1) @ArrayMaxSize(3) @ArrayUnique() @IsIn([60,90,120],{each:true}) allowedDurations!:number[];
}
export class UpdateResourceDto extends VersionDto{
 @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(1,100) @Matches(/\S/) name?:string;
 @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(1,60) sport?:string;
 @ValidateIf((_,v)=>v!==undefined) @IsBoolean() active?:boolean;
 @ValidateIf((_,v)=>v!==undefined) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(3) @ArrayUnique() @IsIn([60,90,120],{each:true}) allowedDurations?:number[];
}
export class UploadDto{
 @IsString() @Matches(/^[a-zA-Z0-9_-]{1,128}$/) turfId!:string;
 @IsIn(['image/jpeg','image/png','image/webp']) mimeType!:string;
 @IsInt() @Min(1) @Max(10485760) sizeBytes!:number;
}
export class AttachDto extends VersionDto{
 @IsString() @Matches(/^[a-zA-Z0-9_-]{1,128}$/) ticketId!:string;
 @IsString() @Length(0,250) alt!:string;
}
export class GalleryDto extends VersionDto{
 @IsArray() @ArrayMaxSize(10) @ArrayUnique() @IsString({each:true}) imageIds!:string[];
 @IsString() @Length(1,128) coverImageId!:string;
}
