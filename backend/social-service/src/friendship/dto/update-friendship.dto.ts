import { IsEnum } from 'class-validator';
import { FriendshipStatus } from '../friendship-status';

export class UpdateFriendshipDto {
  @IsEnum(FriendshipStatus)
  status: FriendshipStatus;
}