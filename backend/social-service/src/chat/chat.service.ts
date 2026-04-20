import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ChatService {
  constructor(private prisma: PrismaService) {}

  // ══════════ DIRECT MESSAGE (CONVERSATION) METHODS ══════════

  async createConversation(participantIds: string[]) {
    if (participantIds.length < 2) {
      throw new BadRequestException('Need at least 2 participants');
    }

    const conversation = await this.prisma.conversation.create({
      data: {
        participants: {
          create: participantIds.map((userId) => ({ userId })),
        },
      },
      include: {
        participants: true,
      },
    });

    return conversation;
  }

  async getUserConversations(userId: string) {
    return this.prisma.conversation.findMany({
      where: {
        participants: {
          some: { userId },
        },
      },
      include: {
        participants: true,
        messages: {
          orderBy: { sent_at: 'desc' },
          take: 1,
        },
      },
    });
  }

  async sendDirectMessage(
    senderId: string,
    conversationId: string,
    content: string,
    citation_data?: any,
  ) {
    const isParticipant = await this.prisma.userConversation.findUnique({
      where: {
        userId_conversationId: {
          userId: senderId,
          conversationId,
        },
      },
    });

    if (!isParticipant) {
      throw new BadRequestException('You are not in this conversation');
    }

    return this.prisma.message.create({
      data: {
        content,
        senderId,
        conversationId,
        type: citation_data ? 'CITATION' : 'TEXT',
        citation_data: citation_data || null,
      },
    });
  }

  async getDirectMessages(conversationId: string, userId: string, limit = 50) {
    const isParticipant = await this.prisma.userConversation.findUnique({
      where: {
        userId_conversationId: {
          userId,
          conversationId,
        },
      },
    });

    if (!isParticipant) {
      throw new NotFoundException('Conversation Not Found');
    }

    return this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { sent_at: 'desc' },
      take: limit,
    });
  }

  // ══════════ CHANNEL METHODS ══════════

  async createChannel(
    userId: string,
    name: string,
    description?: string,
    is_private?: boolean,
    clearance_required?: number,
  ) {
    if (!userId) throw new ForbiddenException('Not authenticated');

    const channel = await this.prisma.channel.create({
      data: {
        name,
        description,
        is_private: is_private || false,
        clearance_required: Math.min(clearance_required || 1, 4),
        created_by_user_id: userId,
        members: {
          create: { userId },  // Creator joins automatically
        },
      },
      include: {
        members: true,
      },
    });

    return channel;
  }

  async listChannels(userId: string, clearance_level: number) {
    if (!userId) throw new ForbiddenException('Not authenticated');

    // Return public channels the user's clearance level permits, plus channels user is in
    const channels = await this.prisma.channel.findMany({
      where: {
        OR: [
          // Channels user is already a member of
          {
            members: {
              some: { userId },
            },
          },
          // Public channels user's clearance permits
          {
            AND: [
              { is_private: false },
              { clearance_required: { lte: clearance_level } },
            ],
          },
        ],
      },
      include: {
        members: true,
      },
    });

    return channels;
  }

  async joinChannel(userId: string, channelId: string, clearance_level: number) {
    if (!userId) throw new ForbiddenException('Not authenticated');

    const channel = await this.prisma.channel.findUnique({
      where: { id: channelId },
    });

    if (!channel) throw new NotFoundException('Channel not found');

    // Check clearance level
    if (clearance_level < channel.clearance_required) {
      throw new ForbiddenException(
        `Insufficient clearance level. Required: ${channel.clearance_required}, You have: ${clearance_level}`,
      );
    }

    // Check if already a member
    const existing = await this.prisma.channelMember.findUnique({
      where: {
        channelId_userId: {
          channelId,
          userId,
        },
      },
    });

    if (existing) {
      throw new BadRequestException('Already a member of this channel');
    }

    const member = await this.prisma.channelMember.create({
      data: {
        channelId,
        userId,
      },
    });

    return member;
  }

  async sendChannelMessage(
    userId: string,
    channelId: string,
    content: string,
    type: 'TEXT' | 'CITATION' | 'GAP_NOTIFICATION' | 'SYSTEM' = 'TEXT',
    citation_data?: any,
  ) {
    if (!userId) throw new ForbiddenException('Not authenticated');

    // Verify user is in channel
    const member = await this.prisma.channelMember.findUnique({
      where: {
        channelId_userId: {
          channelId,
          userId,
        },
      },
    });

    if (!member) {
      throw new ForbiddenException('Not a member of this channel');
    }

    return this.prisma.message.create({
      data: {
        content,
        senderId: userId,
        channelId,
        type,
        citation_data: citation_data || null,
      },
    });
  }

  async getChannelMessages(channelId: string, userId: string, limit = 50) {
    if (!userId) throw new ForbiddenException('Not authenticated');

    // Verify user is in channel
    const member = await this.prisma.channelMember.findUnique({
      where: {
        channelId_userId: {
          channelId,
          userId,
        },
      },
    });

    if (!member) {
      throw new ForbiddenException('Not a member of this channel');
    }

    return this.prisma.message.findMany({
      where: { channelId },
      orderBy: { sent_at: 'desc' },
      take: limit,
    });
  }

  // Backward compatibility: rename old methods
  async sendMessage(senderId: string, conversationId: string, content: string) {
    return this.sendDirectMessage(senderId, conversationId, content);
  }

  async getMessages(conversationId: string, userId: string, limit = 50) {
    return this.getDirectMessages(conversationId, userId, limit);
  }
}
