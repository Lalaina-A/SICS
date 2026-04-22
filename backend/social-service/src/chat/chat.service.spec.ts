import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { PrismaService } from '../prisma/prisma.service';

const mockPrisma = {
  conversation: {
    create: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
  },
  userConversation: {
    findUnique: jest.fn(),
  },
  message: {
    create: jest.fn(),
    findMany: jest.fn(),
  },
  channel: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
  channelMember: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
};

describe('ChatService', () => {
  let service: ChatService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
  });

  // ══════════════════════════════════════════════════════════════
  // createConversation
  // ══════════════════════════════════════════════════════════════

  describe('createConversation', () => {
    it('throws BadRequestException when fewer than 2 participants', async () => {
      await expect(
        service.createConversation(['only-one-user']),
      ).rejects.toThrow(BadRequestException);
    });

    it('calls prisma.conversation.create with mapped participants', async () => {
      const participantIds = ['user-1', 'user-2'];
      const mockConversation = {
        id: 'conv-1',
        participants: [{ userId: 'user-1' }, { userId: 'user-2' }],
      };
      mockPrisma.conversation.create.mockResolvedValue(mockConversation);

      const result = await service.createConversation(participantIds);

      expect(mockPrisma.conversation.create).toHaveBeenCalledWith({
        data: {
          participants: {
            create: participantIds.map((userId) => ({ userId })),
          },
        },
        include: {
          participants: true,
        },
      });
      expect(result).toEqual(mockConversation);
    });
  });

  // ══════════════════════════════════════════════════════════════
  // sendDirectMessage
  // ══════════════════════════════════════════════════════════════

  describe('sendDirectMessage', () => {
    it('throws BadRequestException if user not in conversation', async () => {
      mockPrisma.userConversation.findUnique.mockResolvedValue(null);

      await expect(
        service.sendDirectMessage('user-1', 'conv-1', 'hello'),
      ).rejects.toThrow(BadRequestException);
    });

    it('creates a TEXT message when no citation_data', async () => {
      mockPrisma.userConversation.findUnique.mockResolvedValue({
        userId: 'user-1',
        conversationId: 'conv-1',
      });
      const mockMessage = { id: 'msg-1', content: 'hello', type: 'TEXT' };
      mockPrisma.message.create.mockResolvedValue(mockMessage);

      const result = await service.sendDirectMessage(
        'user-1',
        'conv-1',
        'hello',
      );

      expect(mockPrisma.message.create).toHaveBeenCalledWith({
        data: {
          content: 'hello',
          senderId: 'user-1',
          conversationId: 'conv-1',
          type: 'TEXT',
          citation_data: null,
        },
      });
      expect(result).toEqual(mockMessage);
    });

    it('creates a CITATION message when citation_data is provided', async () => {
      mockPrisma.userConversation.findUnique.mockResolvedValue({
        userId: 'user-1',
        conversationId: 'conv-1',
      });
      const citationData = { source: 'doc-42', excerpt: 'relevant passage' };
      const mockMessage = {
        id: 'msg-2',
        content: 'see this citation',
        type: 'CITATION',
        citation_data: citationData,
      };
      mockPrisma.message.create.mockResolvedValue(mockMessage);

      const result = await service.sendDirectMessage(
        'user-1',
        'conv-1',
        'see this citation',
        citationData,
      );

      expect(mockPrisma.message.create).toHaveBeenCalledWith({
        data: {
          content: 'see this citation',
          senderId: 'user-1',
          conversationId: 'conv-1',
          type: 'CITATION',
          citation_data: citationData,
        },
      });
      expect(result).toEqual(mockMessage);
    });
  });

  // ══════════════════════════════════════════════════════════════
  // getDirectMessages
  // ══════════════════════════════════════════════════════════════

  describe('getDirectMessages', () => {
    it('throws NotFoundException if user not in conversation', async () => {
      mockPrisma.userConversation.findUnique.mockResolvedValue(null);

      await expect(
        service.getDirectMessages('conv-1', 'user-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('returns messages ordered desc with limit', async () => {
      mockPrisma.userConversation.findUnique.mockResolvedValue({
        userId: 'user-1',
        conversationId: 'conv-1',
      });
      const mockMessages = [
        { id: 'msg-2', sent_at: new Date('2024-01-02') },
        { id: 'msg-1', sent_at: new Date('2024-01-01') },
      ];
      mockPrisma.message.findMany.mockResolvedValue(mockMessages);

      const result = await service.getDirectMessages('conv-1', 'user-1', 10);

      expect(mockPrisma.message.findMany).toHaveBeenCalledWith({
        where: { conversationId: 'conv-1' },
        orderBy: { sent_at: 'desc' },
        take: 10,
      });
      expect(result).toEqual(mockMessages);
    });
  });

  // ══════════════════════════════════════════════════════════════
  // createChannel
  // ══════════════════════════════════════════════════════════════

  describe('createChannel', () => {
    it('throws ForbiddenException if userId is falsy', async () => {
      await expect(service.createChannel('', 'General')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('clamps clearance_required to max 4', async () => {
      const mockChannel = {
        id: 'ch-1',
        name: 'topsecret',
        clearance_required: 4,
        members: [{ userId: 'user-1' }],
      };
      mockPrisma.channel.create.mockResolvedValue(mockChannel);

      await service.createChannel('user-1', 'topsecret', undefined, false, 99);

      expect(mockPrisma.channel.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            clearance_required: 4,
          }),
        }),
      );
    });

    it('creates channel and auto-joins creator', async () => {
      const mockChannel = {
        id: 'ch-1',
        name: 'General',
        description: 'A general channel',
        is_private: false,
        clearance_required: 2,
        created_by_user_id: 'user-1',
        members: [{ userId: 'user-1' }],
      };
      mockPrisma.channel.create.mockResolvedValue(mockChannel);

      const result = await service.createChannel(
        'user-1',
        'General',
        'A general channel',
        false,
        2,
      );

      expect(mockPrisma.channel.create).toHaveBeenCalledWith({
        data: {
          name: 'General',
          description: 'A general channel',
          is_private: false,
          clearance_required: 2,
          created_by_user_id: 'user-1',
          members: {
            create: { userId: 'user-1' },
          },
        },
        include: {
          members: true,
        },
      });
      expect(result).toEqual(mockChannel);
    });
  });

  // ══════════════════════════════════════════════════════════════
  // listChannels
  // ══════════════════════════════════════════════════════════════

  describe('listChannels', () => {
    it('queries channels where user is member OR (public AND clearance_required <= user level)', async () => {
      const mockChannels = [
        { id: 'ch-1', is_private: false, clearance_required: 1 },
        { id: 'ch-2', is_private: false, clearance_required: 3 },
      ];
      mockPrisma.channel.findMany.mockResolvedValue(mockChannels);

      const result = await service.listChannels('user-1', 3);

      expect(mockPrisma.channel.findMany).toHaveBeenCalledWith({
        where: {
          OR: [
            {
              members: {
                some: { userId: 'user-1' },
              },
            },
            {
              AND: [{ is_private: false }, { clearance_required: { lte: 3 } }],
            },
          ],
        },
        include: {
          members: true,
        },
      });
      expect(result).toEqual(mockChannels);
    });
  });

  // ══════════════════════════════════════════════════════════════
  // joinChannel
  // ══════════════════════════════════════════════════════════════

  describe('joinChannel', () => {
    it('throws NotFoundException if channel not found', async () => {
      mockPrisma.channel.findUnique.mockResolvedValue(null);

      await expect(service.joinChannel('user-1', 'ch-999', 3)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws ForbiddenException if clearance insufficient', async () => {
      mockPrisma.channel.findUnique.mockResolvedValue({
        id: 'ch-1',
        clearance_required: 4,
      });

      await expect(service.joinChannel('user-1', 'ch-1', 2)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('throws BadRequestException if already a member', async () => {
      mockPrisma.channel.findUnique.mockResolvedValue({
        id: 'ch-1',
        clearance_required: 1,
      });
      mockPrisma.channelMember.findUnique.mockResolvedValue({
        channelId: 'ch-1',
        userId: 'user-1',
      });

      await expect(service.joinChannel('user-1', 'ch-1', 3)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  // ══════════════════════════════════════════════════════════════
  // sendChannelMessage
  // ══════════════════════════════════════════════════════════════

  describe('sendChannelMessage', () => {
    it('throws ForbiddenException if not a member', async () => {
      mockPrisma.channelMember.findUnique.mockResolvedValue(null);

      await expect(
        service.sendChannelMessage('user-1', 'ch-1', 'hello'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('creates message with correct type', async () => {
      mockPrisma.channelMember.findUnique.mockResolvedValue({
        channelId: 'ch-1',
        userId: 'user-1',
      });
      const mockMessage = {
        id: 'msg-1',
        content: 'hello channel',
        senderId: 'user-1',
        channelId: 'ch-1',
        type: 'TEXT',
        citation_data: null,
      };
      mockPrisma.message.create.mockResolvedValue(mockMessage);

      const result = await service.sendChannelMessage(
        'user-1',
        'ch-1',
        'hello channel',
        'TEXT',
      );

      expect(mockPrisma.message.create).toHaveBeenCalledWith({
        data: {
          content: 'hello channel',
          senderId: 'user-1',
          channelId: 'ch-1',
          type: 'TEXT',
          citation_data: null,
        },
      });
      expect(result).toEqual(mockMessage);
    });
  });
});
