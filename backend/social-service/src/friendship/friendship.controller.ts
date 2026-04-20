import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { FriendshipService } from './friendship.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/auth.decorator';
import { CreateFriendshipDto } from './dto/create-friendship.dto';
import { UpdateFriendshipDto } from './dto/update-friendship.dto';
import { SkipThrottle } from '@nestjs/throttler';
import { FriendshipGateway } from './friendship.gateway';

interface AuthenticatedUser {
  userId: string;
  clearance_level: number;
}

@Controller('friendships')
@UseGuards(AuthGuard)
export class FriendshipController {
  constructor(
    private friendshipService: FriendshipService,
    private friendshipGateway: FriendshipGateway,
  ) {}

  @SkipThrottle()
  @Post()
  sendRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateFriendshipDto,
  ) {
    return this.friendshipService.sendFriendRequest(user.userId, dto.receiverId).then((friendship) => {
      this.friendshipGateway.notifyFriendRequestReceived(dto.receiverId, friendship);
      return friendship;
    });
  }

  @Get()
  @SkipThrottle()
  getAllFriendships(@CurrentUser() user: AuthenticatedUser) {
    return this.friendshipService.getAllRelationships(user.userId);
  }

  @Get('friends')
  @SkipThrottle()
  getFriends(
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.friendshipService.getFriends(user.userId);
  }

  @Get('pending')
  @SkipThrottle()
  getPending(
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.friendshipService.getPendingRequests(user.userId);
  }

  @Patch(':id')
  updateStatus(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateFriendshipDto,
  ) {
    return this.friendshipService.updateFriendshipStatus(id, user.userId, dto.status).then((result) => {
      this.friendshipGateway.notifyFriendRequestUpdated(result.friendship.senderId, result.friendship);
      this.friendshipGateway.notifyFriendRequestUpdated(result.friendship.receiverId, result.friendship);

      if (result.conversation) {
        this.friendshipGateway.notifyConversationCreated(result.friendship.senderId, result.conversation);
        this.friendshipGateway.notifyConversationCreated(result.friendship.receiverId, result.conversation);
      }

      return result;
    });
  }

  @Delete(':id')
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.friendshipService.removeFriend(id, user.userId).then((friendship) => {
      this.friendshipGateway.notifyFriendRequestUpdated(friendship.senderId, friendship);
      this.friendshipGateway.notifyFriendRequestUpdated(friendship.receiverId, friendship);
      return friendship;
    });
  }

  @Get('status/online')
  @SkipThrottle()
  getOnlineUsers() {
    return this.friendshipGateway.getOnlineUsers();
  }
}