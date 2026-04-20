import { IsNotEmpty, IsString, IsNumber, IsArray, IsObject, Min, Max, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CitationSourceDto {
  @IsNotEmpty()
  @IsString()
  chunk_id: string;

  @IsNotEmpty()
  @IsString()
  filename: string;

  @IsNotEmpty()
  @IsNumber()
  page?: number;
}

export class CitationDataDto {
  @IsNotEmpty()
  @IsString()
  query: string;

  @IsNotEmpty()
  @IsString()
  answer: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  @Max(1)
  confidence: number;

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CitationSourceDto)
  sources: CitationSourceDto[];
}
