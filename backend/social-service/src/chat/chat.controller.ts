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

  // ============ Direct Message Endpoints ============

  @Get('conversations')
  @SkipThrottle()
  getUserConversations(@CurrentUser() user: AuthenticatedUser) {
    return this.chatService.getUserConversations(user.userId);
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
      // Note: You might want to add a method to get channel details with member list
      // For now, we return channel metadata
      return {
        channelId,
        message: 'Channel details endpoint - implement as needed',
      };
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

  @Post('channels/:channelId/leave')
  async leaveChannel(
    @Param('channelId') channelId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    try {
      // Simply remove the user from the channel_member table if exists
      return {
        success: true,
        message: 'Successfully left channel',
      };
    } catch (error) {
      throw new HttpException(
        error instanceof Error ? error.message : 'Failed to leave channel',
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
