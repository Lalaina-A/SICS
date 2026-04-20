import { IsNotEmpty, IsString, IsUUID, IsOptional, IsObject, IsIn } from 'class-validator';

export class SendChannelMessageDto {
  @IsNotEmpty()
  @IsString()
  content: string;

  @IsOptional()
  @IsIn(['TEXT', 'CITATION', 'GAP_NOTIFICATION', 'SYSTEM'])
  type?: 'TEXT' | 'CITATION' | 'GAP_NOTIFICATION' | 'SYSTEM';

  @IsOptional()
  @IsObject()
  citation_data?: {
    query: string;
    answer: string;
    confidence: number;
    sources: Array<{
      chunk_id: string;
      filename: string;
      page?: number;
    }>;
  };  // For forwarded RAG answers
}
