import { IsEnum } from 'class-validator';
import { FriendshipStatus } from '@prisma/client';

export class UpdateFriendshipDto {
  @IsEnum(FriendshipStatus)
  status: FriendshipStatus;
}