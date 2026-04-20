import { IsNotEmpty, IsString, IsUUID, IsOptional, IsEnum, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CitationDataDto } from './citation-data.dto';

export class SendMessageDto {
  @IsNotEmpty()
  @IsString()
  content: string;

  @IsOptional()
  @IsUUID()
  conversationId?: string;  // For direct messages

  @IsOptional()
  @IsUUID()
  channelId?: string;  // For channel messages

  @IsOptional()
  @IsEnum(['TEXT', 'CITATION', 'SYSTEM'])
  type?: string;  // Message type, defaults to TEXT

  @IsOptional()
  @ValidateNested()
  @Type(() => CitationDataDto)
  citation_data?: CitationDataDto;  // For CITATION messages
}
