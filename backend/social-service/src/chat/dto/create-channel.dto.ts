import { IsNotEmpty, IsString, IsOptional, IsBoolean, IsInt, Min, Max } from 'class-validator';

export class CreateChannelDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  is_private?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(4)
  clearance_required?: number;
}
