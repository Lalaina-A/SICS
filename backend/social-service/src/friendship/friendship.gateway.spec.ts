import { Test, TestingModule } from '@nestjs/testing';
import { FriendshipGateway } from './friendship.gateway';
import { FriendshipService } from './friendship.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Socket } from 'socket.io';
import { FriendshipStatus } from './friendship-status';

describe('FriendshipGateway', () => {
  let gateway: FriendshipGateway;
  let friendshipService: {
    sendFriendRequest: jest.Mock;
    updateFriendshipStatus: jest.Mock;
  };
  let jwtService: {
    verifyAsync: jest.Mock;
  };
  let configService: {
    get: jest.Mock;
  };

  beforeEach(async () => {
    friendshipService = {
      sendFriendRequest: jest.fn(),
      updateFriendshipStatus: jest.fn(),
    };

    jwtService = {
      verifyAsync: jest.fn(),
    };

    configService = {
      get: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FriendshipGateway,
        { provide: FriendshipService, useValue: friendshipService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    gateway = module.get<FriendshipGateway>(FriendshipGateway);
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });

  it('should disconnect when token is missing', async () => {
    const disconnect = jest.fn();
    const client = {
      id: 'socket-1',
      handshake: { auth: {}, headers: {} },
      data: {},
      disconnect,
    } as unknown as Socket;

    await gateway.handleConnection(client);

    expect(disconnect).toHaveBeenCalled();
  });

  it('should attach userId and keep socket on valid connection', async () => {
    configService.get.mockReturnValue('secret');
    jwtService.verifyAsync.mockResolvedValue({ userId: 'user-1' });

    const disconnect = jest.fn();
    const client = {
      id: 'socket-1',
      handshake: { auth: { token: 'Bearer token-value' }, headers: {} },
      data: {},
      disconnect,
    } as unknown as Socket;

    await gateway.handleConnection(client);

    expect(jwtService.verifyAsync).toHaveBeenCalledWith('token-value', {
      secret: 'secret',
    });
    expect((client as any).data.userId).toBe('user-1');
    expect(disconnect).not.toHaveBeenCalled();

    const sockets = (gateway as any).userSockets.get('user-1');
    expect(sockets.has('socket-1')).toBe(true);
  });

  it('should send friend request and emit to receiver sockets', async () => {
    const to = jest.fn();
    const emit = jest.fn();
    to.mockReturnValue({ emit });
    (gateway as any).server = { to };

    (gateway as any).userSockets.set('receiver-1', new Set(['sock-a', 'sock-b']));

    const friendship = {
      id: 'friendship-1',
      senderId: 'sender-1',
      receiverId: 'receiver-1',
      status: FriendshipStatus.PENDING,
    };
    friendshipService.sendFriendRequest.mockResolvedValue(friendship);

    const client = {
      data: { userId: 'sender-1' },
    } as unknown as Socket;

    const result = await gateway.handleSendFriendRequest(client, {
      receiverId: 'receiver-1',
    });

    expect(friendshipService.sendFriendRequest).toHaveBeenCalledWith(
      'sender-1',
      'receiver-1',
    );
    expect(to).toHaveBeenNthCalledWith(1, 'sock-a');
    expect(to).toHaveBeenNthCalledWith(2, 'sock-b');
    expect(emit).toHaveBeenCalledWith('friend_request_received', friendship);
    expect(result).toEqual({ success: true, friendship });
  });

  it('should emit updates and conversation when request is accepted', async () => {
    const to = jest.fn();
    const emit = jest.fn();
    to.mockReturnValue({ emit });
    (gateway as any).server = { to };

    (gateway as any).userSockets.set('sender-1', new Set(['sender-sock']));
    (gateway as any).userSockets.set('receiver-1', new Set(['receiver-sock']));

    const friendship = {
      id: 'friendship-1',
      senderId: 'sender-1',
      receiverId: 'receiver-1',
      status: FriendshipStatus.ACCEPTED,
    };
    const conversation = {
      id: 'conv-1',
      participants: [],
    };

    friendshipService.updateFriendshipStatus.mockResolvedValue({
      friendship,
      conversation,
    });

    const client = {
      data: { userId: 'receiver-1' },
    } as unknown as Socket;

    const result = await gateway.handleRespondFriendRequest(client, {
      friendshipId: 'friendship-1',
      status: FriendshipStatus.ACCEPTED,
    });

    expect(friendshipService.updateFriendshipStatus).toHaveBeenCalledWith(
      'friendship-1',
      'receiver-1',
      FriendshipStatus.ACCEPTED,
    );
    expect(emit).toHaveBeenCalledWith('friend_request_updated', friendship);
    expect(emit).toHaveBeenCalledWith('conversation_created', conversation);
    expect(result).toEqual({ success: true, friendship, conversation });
  });
});
