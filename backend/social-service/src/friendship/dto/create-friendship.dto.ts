import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateFriendshipDto {
  @IsNotEmpty()
  @IsUUID()
  receiverId: string;
}