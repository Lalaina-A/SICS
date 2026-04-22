import { Test, TestingModule } from '@nestjs/testing';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

// ─── helpers ────────────────────────────────────────────────────────────────

/** Returns a fresh mock socket object for every test so mutations don't leak. */
const createMockSocket = (overrides: Record<string, any> = {}) => ({
  id: 'socket-id-1',
  handshake: { auth: { token: 'Bearer valid-token' }, headers: {} },
  data: {} as any,
  join: jest.fn(),
  leave: jest.fn(),
  to: jest.fn().mockReturnThis(),
  emit: jest.fn(),
  disconnect: jest.fn(),
  ...overrides,
});

// ─── suite ──────────────────────────────────────────────────────────────────

describe('ChatGateway', () => {
  let gateway: ChatGateway;
  let mockChatService: jest.Mocked<
    Pick<
      ChatService,
      | 'sendChannelMessage'
      | 'sendDirectMessage'
      | 'joinChannel'
      | 'listChannels'
    >
  >;
  let mockJwtService: { verifyAsync: jest.Mock };
  let mockConfigService: { get: jest.Mock };
  let mockServer: { emit: jest.Mock; to: jest.Mock };

  beforeEach(async () => {
    jest.clearAllMocks();

    mockChatService = {
      sendChannelMessage: jest.fn(),
      sendDirectMessage: jest.fn(),
      joinChannel: jest.fn(),
      listChannels: jest.fn(),
    };

    // Default: valid token resolves successfully
    mockJwtService = {
      verifyAsync: jest
        .fn()
        .mockResolvedValue({ userId: 'user-1', clearance_level: 2 }),
    };

    mockConfigService = {
      get: jest.fn().mockReturnValue('test-jwt-secret'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatGateway,
        { provide: ChatService, useValue: mockChatService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    gateway = module.get<ChatGateway>(ChatGateway);

    // @WebSocketServer() is undefined in unit tests — assign a mock server.
    mockServer = {
      emit: jest.fn(),
      to: jest.fn().mockReturnThis(),
    };
    gateway.server = mockServer as any;
  });

  // ══════════════════════════════════════════════════════════════
  // handleConnection
  // ══════════════════════════════════════════════════════════════

  describe('handleConnection', () => {
    it('disconnects client if no token provided', async () => {
      const socket = createMockSocket({
        handshake: { auth: {}, headers: {} },
      });

      await gateway.handleConnection(socket as any);

      expect(socket.disconnect).toHaveBeenCalled();
    });

    it('disconnects client if JWT verification fails', async () => {
      mockJwtService.verifyAsync.mockRejectedValue(new Error('jwt malformed'));
      const socket = createMockSocket();

      await gateway.handleConnection(socket as any);

      expect(socket.disconnect).toHaveBeenCalled();
    });

    it('sets client.data.userId and clearance_level on valid token', async () => {
      const socket = createMockSocket();

      await gateway.handleConnection(socket as any);

      expect(socket.data.userId).toBe('user-1');
      expect(socket.data.clearance_level).toBe(2);
    });

    it('emits user_online only on first connection (not duplicate)', async () => {
      // First connection for user-1
      const socket1 = createMockSocket({ id: 'socket-id-1' });
      await gateway.handleConnection(socket1 as any);

      // Second connection — same userId, different socket id
      const socket2 = createMockSocket({ id: 'socket-id-2' });
      await gateway.handleConnection(socket2 as any);

      // user_online must have been emitted exactly once (first connection only)
      const userOnlineCalls = (mockServer.emit as jest.Mock).mock.calls.filter(
        ([event]) => event === 'user_online',
      );
      expect(userOnlineCalls).toHaveLength(1);
      expect(userOnlineCalls[0]).toEqual(['user_online', { userId: 'user-1' }]);
    });
  });

  // ══════════════════════════════════════════════════════════════
  // handleDisconnect
  // ══════════════════════════════════════════════════════════════

  describe('handleDisconnect', () => {
    it('emits user_offline when last socket for user disconnects', async () => {
      const socket = createMockSocket({ id: 'socket-id-1' });
      // Populate userSockets via handleConnection
      await gateway.handleConnection(socket as any);
      (mockServer.emit as jest.Mock).mockClear();

      gateway.handleDisconnect(socket as any);

      expect(mockServer.emit).toHaveBeenCalledWith('user_offline', {
        userId: 'user-1',
      });
    });

    it('does not emit user_offline if user still has other sockets', async () => {
      const socket1 = createMockSocket({ id: 'socket-id-1' });
      const socket2 = createMockSocket({ id: 'socket-id-2' });

      // Connect twice — user-1 now has two open sockets
      await gateway.handleConnection(socket1 as any);
      await gateway.handleConnection(socket2 as any);
      (mockServer.emit as jest.Mock).mockClear();

      // Disconnect only the first socket; user-1 still has socket2
      gateway.handleDisconnect(socket1 as any);

      const userOfflineCalls = (mockServer.emit as jest.Mock).mock.calls.filter(
        ([event]) => event === 'user_offline',
      );
      expect(userOfflineCalls).toHaveLength(0);
    });
  });

  // ══════════════════════════════════════════════════════════════
  // handleMessage — channel message
  // ══════════════════════════════════════════════════════════════

  describe('handleSendMessage (channel message)', () => {
    it('calls chatService.sendChannelMessage and emits to channel room', async () => {
      const socket = createMockSocket();
      socket.data = { userId: 'user-1', clearance_level: 2 };

      const mockMessage = {
        id: 'msg-1',
        content: 'hello channel',
        type: 'TEXT',
      };
      mockChatService.sendChannelMessage.mockResolvedValue(mockMessage as any);

      const payload = {
        channelId: 'ch-1',
        content: 'hello channel',
        type: 'TEXT',
      };

      const result = await gateway.handleMessage(payload, socket as any);

      expect(mockChatService.sendChannelMessage).toHaveBeenCalledWith(
        'user-1',
        'ch-1',
        'hello channel',
        'TEXT',
        null,
      );
      // server.to('channel:ch-1') returns server (mockReturnThis), then .emit is called
      expect(mockServer.to).toHaveBeenCalledWith('channel:ch-1');
      expect(mockServer.emit).toHaveBeenCalledWith('new_message', mockMessage);
      expect(result).toEqual({ success: true, message: mockMessage });
    });
  });

  // ══════════════════════════════════════════════════════════════
  // handleMessage — direct message
  // ══════════════════════════════════════════════════════════════

  describe('handleSendMessage (DM)', () => {
    it('calls chatService.sendDirectMessage and emits to conversation room', async () => {
      const socket = createMockSocket();
      socket.data = { userId: 'user-1', clearance_level: 2 };

      const mockMessage = {
        id: 'msg-2',
        content: 'hey there',
        type: 'TEXT',
      };
      mockChatService.sendDirectMessage.mockResolvedValue(mockMessage as any);

      const payload = {
        conversationId: 'conv-1',
        content: 'hey there',
      };

      const result = await gateway.handleMessage(payload, socket as any);

      expect(mockChatService.sendDirectMessage).toHaveBeenCalledWith(
        'user-1',
        'conv-1',
        'hey there',
      );
      expect(mockServer.to).toHaveBeenCalledWith('conversation:conv-1');
      expect(mockServer.emit).toHaveBeenCalledWith('new_message', mockMessage);
      expect(result).toEqual({ success: true, message: mockMessage });
    });
  });

  // ══════════════════════════════════════════════════════════════
  // getOnlineUsers
  // ══════════════════════════════════════════════════════════════

  describe('getOnlineUsers', () => {
    it('returns array of currently connected user IDs', async () => {
      // No connections yet — should be empty
      expect(gateway.getOnlineUsers()).toEqual([]);

      // Connect user-1
      const socket = createMockSocket({ id: 'socket-id-1' });
      await gateway.handleConnection(socket as any);

      const onlineUsers = gateway.getOnlineUsers();
      expect(onlineUsers).toContain('user-1');
      expect(onlineUsers).toHaveLength(1);
    });
  });
});
