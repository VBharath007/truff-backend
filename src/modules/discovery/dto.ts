import {Transform} from 'class-transformer';
import {IsInt,IsNumber,IsString,Length,Max,Min,ValidateIf} from 'class-validator';
export class DiscoveryQuery{
 @ValidateIf((_,v)=>v!==undefined) @Transform(({value})=>typeof value==='string'&&value.trim()!==''?Number(value):NaN) @IsNumber() @Min(-90) @Max(90) lat?:number;
 @ValidateIf((_,v)=>v!==undefined) @Transform(({value})=>typeof value==='string'&&value.trim()!==''?Number(value):NaN) @IsNumber() @Min(-180) @Max(180) lng?:number;
 @ValidateIf((_,v)=>v!==undefined) @Transform(({value})=>typeof value==='string'&&value.trim()!==''?Number(value):NaN) @IsNumber() @Min(1) @Max(25) radiusKm?:number;
 @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(1,100) city?:string;
 @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(1,100) area?:string;
 @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(1,60) sport?:string;
 @ValidateIf((_,v)=>v!==undefined) @Transform(({value})=>typeof value==='string'&&value.trim()!==''?Number(value):NaN) @IsInt() @Min(0) @Max(20000000) maxPricePaise?:number;
 @ValidateIf((_,v)=>v!==undefined) @Transform(({value})=>typeof value==='string'&&value.trim()!==''?Number(value):NaN) @IsInt() @Min(1) @Max(50) limit?:number;
 @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(1,2048) cursor?:string;
}
