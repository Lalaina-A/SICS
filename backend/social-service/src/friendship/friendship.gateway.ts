import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { FriendshipService } from './friendship.service';
import { UsePipes, ValidationPipe } from '@nestjs/common';
import { CreateFriendshipDto } from './dto/create-friendship.dto';
import { FriendshipStatus } from './friendship-status';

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
  namespace: '/friendship',
})
export class FriendshipGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private userSockets = new Map<string, Set<string>>();

  constructor(
    private readonly friendshipService: FriendshipService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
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
        secret,
      });

      const userId = payload.userId;
      const clearance_level = payload.clearance_level || 1;

      client.data = {
        userId,
        clearance_level,
      };

      const sockets = this.userSockets.get(userId) ?? new Set<string>();
      const wasOffline = sockets.size === 0;
      sockets.add(client.id);
      this.userSockets.set(userId, sockets);

      // Broadcast user came online only if this is their first connection
      if (wasOffline) {
        this.server.emit('user_online', { userId });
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

  @SubscribeMessage('send_friend_request')
  @UsePipes(new ValidationPipe())
  async handleSendFriendRequest(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: CreateFriendshipDto,
  ) {

    const senderId = client.data.userId;
    const friendship = await this.friendshipService.sendFriendRequest(
      senderId,
      data.receiverId,
    );

    this.notifyFriendRequestReceived(data.receiverId, friendship);

    return { success: true, friendship };
  }

  @SubscribeMessage('respond_friend_request')
  async handleRespondFriendRequest(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { friendshipId: string; status: FriendshipStatus },
  ) {
    const userId = client.data.userId;
    const result = await this.friendshipService.updateFriendshipStatus(
      data.friendshipId,
      userId,
      data.status,
    );

    const { friendship, conversation } = result;

    this.notifyFriendRequestUpdated(friendship.senderId, friendship);
    this.notifyFriendRequestUpdated(friendship.receiverId, friendship);

    if (conversation) {
      this.notifyConversationCreated(friendship.senderId, conversation);
      this.notifyConversationCreated(friendship.receiverId, conversation);
    }

    return { success: true, ...result };
  }

  notifyFriendRequestReceived(userId: string, payload: unknown) {
    this.emitToUser(userId, 'friend_request_received', payload);
  }

  notifyFriendRequestUpdated(userId: string, payload: unknown) {
    this.emitToUser(userId, 'friend_request_updated', payload);
  }

  notifyConversationCreated(userId: string, payload: unknown) {
    this.emitToUser(userId, 'conversation_created', payload);
  }

  private emitToUser(userId: string, event: string, payload: unknown) {
    const sockets = this.userSockets.get(userId);
    if (!sockets) {
      return;
    }

    for (const socketId of sockets) {
      this.server.to(socketId).emit(event, payload);
    }
  }

  /**
   * Get list of all currently online users
   */
  getOnlineUsers(): string[] {
    return Array.from(this.userSockets.keys());
  }
}