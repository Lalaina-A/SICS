import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
    clearance_level: number;
  };
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: '/chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private userSockets = new Map<string, Set<string>>();

  constructor(
    private chatService: ChatService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      let token =
        client.handshake.auth?.token || client.handshake.headers?.authorization;

      if (!token) {
        throw new Error('No token found');
      }
      if (token.startsWith('Bearer ')) {
        token = token.split(' ')[1];
      }

      const secret = this.configService.get<string>('JWT_SECRET');
      if (!secret) {
        throw new Error('JWT_SECRET undefined');
      }

      const payload = await this.jwtService.verifyAsync(token, {
        secret: secret,
      });

      const user = payload;
      const sockets = this.userSockets.get(user.userId) ?? new Set<string>();
      const wasOffline = sockets.size === 0;
      sockets.add(client.id);
      this.userSockets.set(user.userId, sockets);

      // Store both userId and clearance_level for access control
      client.data = {
        userId: user.userId,
        clearance_level: user.clearance_level || 1, // Default to level 1 if not provided
      };

      // Broadcast user came online only if this is their first connection
      if (wasOffline) {
        this.server.emit('user_online', { userId: user.userId });
      }
    } catch (error) {
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    const userId = client.data?.userId;
    if (!userId) {
      return;
    }

    const sockets = this.userSockets.get(userId);
    if (!sockets) {
      return;
    }

    sockets.delete(client.id);
    if (sockets.size === 0) {
      this.userSockets.delete(userId);
      // Broadcast user went offline to all connected clients
      this.server.emit('user_offline', { userId });
    }
  }

  @SubscribeMessage('join_conversation')
  async handleJoinConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string },
  ) {
    client.join(`conversation:${data.conversationId}`);
    return { success: true };
  }

  @SubscribeMessage('join_channel')
  async handleJoinChannel(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { channelId: string },
  ) {
    try {
      const { channelId } = data;
      const { userId, clearance_level } = client.data;

      // Validate clearance level at channel join time
      await this.chatService.joinChannel(userId, channelId, clearance_level);

      client.join(`channel:${channelId}`);

      // Notify others in channel that user joined
      this.server.to(`channel:${channelId}`).emit('user_joined_channel', {
        userId,
        channelId,
      });

      return { success: true, message: 'Joined channel successfully' };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Failed to join channel',
      };
    }
  }

  @SubscribeMessage('leave_channel')
  async handleLeaveChannel(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { channelId: string },
  ) {
    const { channelId } = data;
    const { userId } = client.data;

    client.leave(`channel:${channelId}`);

    // Notify others in channel that user left
    this.server.to(`channel:${channelId}`).emit('user_left_channel', {
      userId,
      channelId,
    });

    return { success: true };
  }

  @SubscribeMessage('list_channels')
  async handleListChannels(@ConnectedSocket() client: AuthenticatedSocket) {
    try {
      const { userId, clearance_level } = client.data;
      const channels = await this.chatService.listChannels(
        userId,
        clearance_level,
      );
      return {
        success: true,
        channels,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Failed to list channels',
      };
    }
  }

  @SubscribeMessage('send_message')
  async handleMessage(
    @MessageBody() payload: any,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    try {
      const userId = client.data.userId;
      const payloadObj =
        typeof payload === 'string' ? JSON.parse(payload) : payload;

      // Route to appropriate handler based on payload
      if (payloadObj.channelId) {
        // Channel message
        const message = await this.chatService.sendChannelMessage(
          userId,
          payloadObj.channelId,
          payloadObj.content,
          payloadObj.type || 'TEXT',
          payloadObj.citation_data || null,
        );

        this.server
          .to(`channel:${payloadObj.channelId}`)
          .emit('new_message', message);

        return { success: true, message };
      } else if (payloadObj.conversationId) {
        // Direct message (backward compatibility)
        const message = await this.chatService.sendDirectMessage(
          userId,
          payloadObj.conversationId,
          payloadObj.content,
        );

        this.server
          .to(`conversation:${payloadObj.conversationId}`)
          .emit('new_message', message);

        return { success: true, message };
      } else {
        return {
          success: false,
          error: 'Must provide either channelId or conversationId',
        };
      }
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Failed to send message',
      };
    }
  }

  @SubscribeMessage('typing')
  handleTyping(
    @MessageBody() payload: any,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const userId = client.data.userId;

    const payloadObj =
      typeof payload === 'string' ? JSON.parse(payload) : payload;
    const conversationId = payloadObj.conversationId;
    const channelId = payloadObj.channelId;
    const isTyping = payloadObj.isTyping ?? false;

    if (channelId) {
      client
        .to(`channel:${channelId}`)
        .emit('user_typing', { userId, isTyping });
      return { success: true };
    } else if (conversationId) {
      client
        .to(`conversation:${conversationId}`)
        .emit('user_typing', { userId, isTyping });
      return { success: true };
    } else {
      return {
        success: false,
        error: 'Need conversationId or channelId',
      };
    }
  }

  /**
   * Get list of all currently online user IDs (for presence support)
   */
  getOnlineUsers(): string[] {
    return Array.from(this.userSockets.keys());
  }

  /**
   * Internal method called by admin-service to emit gap notifications to a channel
   * This bypasses Socket.IO client connection and directly emits to the channel room
   */
  async emitGapNotificationToChannel(
    channelId: string,
    gapNotification: any,
  ): Promise<void> {
    this.server.to(`channel:${channelId}`).emit('gap_notification', {
      type: 'GAP_NOTIFICATION',
      gapId: gapNotification.gapId,
      theme: gapNotification.theme,
      description: gapNotification.description,
      created_at: gapNotification.created_at,
    });
  }
}
