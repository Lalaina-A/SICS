import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatGateway } from './chat.gateway';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/auth.decorator';
import { SkipThrottle } from '@nestjs/throttler';
import { CreateChannelDto } from './dto/create-channel.dto';
import { SendChannelMessageDto } from './dto/send-channel-message.dto';

interface AuthenticatedUser {
  userId: string;
  clearance_level: number;
}

@Controller('chat')
@UseGuards(AuthGuard)
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly chatGateway: ChatGateway,
  ) {}

  // ============ Presence Endpoints ============

  @Get('online')
  @SkipThrottle()
  getOnlineUsers() {
    return { online: this.chatGateway.getOnlineUsers() };
  }

  // ============ Mark-as-Read Endpoints ============

  @Post('conversations/:conversationId/read')
  async markConversationAsRead(
    @Param('conversationId') conversationId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.chatService.markConversationAsRead(user.userId, conversationId);
  }

  @Post('channels/:channelId/read')
  async markChannelAsRead(
    @Param('channelId') channelId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.chatService.markChannelAsRead(user.userId, channelId);
  }

  // ============ Channel Member Management ============

  @Get('channels/:channelId/members')
  @SkipThrottle()
  async getChannelMembers(
    @Param('channelId') channelId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    try {
      return await this.chatService.getChannelMembers(channelId);
    } catch (error) {
      throw new HttpException(
        error instanceof Error ? error.message : 'Failed to get members',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Post('channels/:channelId/invite')
  async inviteToChannel(
    @Param('channelId') channelId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { userId: string },
  ) {
    try {
      return await this.chatService.inviteToChannel(user.userId, channelId, body.userId);
    } catch (error) {
      throw new HttpException(
        error instanceof Error ? error.message : 'Failed to invite user',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Post('channels/:channelId/leave')
  async leaveChannel(
    @Param('channelId') channelId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    try {
      return await this.chatService.leaveChannel(user.userId, channelId);
    } catch (error) {
      throw new HttpException(
        error instanceof Error ? error.message : 'Failed to leave channel',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  // ============ Direct Message Endpoints ============

  @Get('conversations')
  @SkipThrottle()
  getUserConversations(@CurrentUser() user: AuthenticatedUser) {
    return this.chatService.getUserConversations(user.userId);
  }

  @Post('conversations')
  async createConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { participantIds: string[] },
  ) {
    // Always ensure the requesting user is a participant
    const ids: string[] = Array.isArray(body?.participantIds)
      ? body.participantIds
      : [];
    if (!ids.includes(user.userId)) {
      ids.push(user.userId);
    }
    try {
      // Return existing conversation if one already exists between these two users
      const existing = await this.chatService.getUserConversations(user.userId);
      const found = existing.find(
        (conv) =>
          conv.participants.length === ids.length &&
          ids.every((id) =>
            conv.participants.some((p: any) => p.userId === id),
          ),
      );
      if (found) {
        return found;
      }
      return await this.chatService.createConversation(ids);
    } catch (error) {
      throw new HttpException(
        error instanceof Error
          ? error.message
          : 'Failed to create conversation',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Get(':conversationId/messages')
  @SkipThrottle()
  getMessages(
    @Param('conversationId') conversationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.chatService.getMessages(conversationId, user.userId, limit);
  }

  // ============ Channel Endpoints ============

  @Post('channels')
  async createChannel(
    @CurrentUser() user: AuthenticatedUser,
    @Body() createChannelDto: CreateChannelDto,
  ) {
    try {
      return await this.chatService.createChannel(
        user.userId,
        createChannelDto.name,
        createChannelDto.description,
        createChannelDto.is_private,
        createChannelDto.clearance_required,
      );
    } catch (error) {
      throw new HttpException(
        error instanceof Error ? error.message : 'Failed to create channel',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Get('channels')
  @SkipThrottle()
  async listChannels(@CurrentUser() user: AuthenticatedUser) {
    try {
      return await this.chatService.listChannels(
        user.userId,
        user.clearance_level,
      );
    } catch (error) {
      throw new HttpException(
        error instanceof Error ? error.message : 'Failed to list channels',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Get('channels/:channelId')
  @SkipThrottle()
  async getChannelDetails(
    @Param('channelId') channelId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    try {
      const members = await this.chatService.getChannelMembers(channelId);
      return { channelId, members };
    } catch (error) {
      throw new HttpException(
        error instanceof Error
          ? error.message
          : 'Failed to get channel details',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Post('channels/:channelId/join')
  async joinChannel(
    @Param('channelId') channelId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    try {
      await this.chatService.joinChannel(
        user.userId,
        channelId,
        user.clearance_level,
      );
      return {
        success: true,
        message: 'Successfully joined channel',
      };
    } catch (error) {
      throw new HttpException(
        error instanceof Error ? error.message : 'Failed to join channel',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Get('channels/:channelId/messages')
  @SkipThrottle()
  async getChannelMessages(
    @Param('channelId') channelId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    try {
      return await this.chatService.getChannelMessages(
        channelId,
        user.userId,
        limit,
      );
    } catch (error) {
      throw new HttpException(
        error instanceof Error
          ? error.message
          : 'Failed to get channel messages',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Post('channels/:channelId/messages')
  async sendChannelMessage(
    @Param('channelId') channelId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() sendChannelMessageDto: SendChannelMessageDto,
  ) {
    try {
      const message = await this.chatService.sendChannelMessage(
        user.userId,
        channelId,
        sendChannelMessageDto.content,
        sendChannelMessageDto.type || 'TEXT',
        sendChannelMessageDto.citation_data || null,
      );
      return {
        success: true,
        message,
      };
    } catch (error) {
      throw new HttpException(
        error instanceof Error
          ? error.message
          : 'Failed to send channel message',
        HttpStatus.BAD_REQUEST,
      );
    }
  }
}
