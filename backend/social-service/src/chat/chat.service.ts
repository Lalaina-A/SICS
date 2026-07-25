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
    const conversations = await this.prisma.conversation.findMany({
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

    // Calculate unread counts per conversation
    const convsWithUnread = await Promise.all(
      conversations.map(async (conv) => {
        const participant = await this.prisma.userConversation.findUnique({
          where: {
            userId_conversationId: {
              userId,
              conversationId: conv.id,
            },
          },
        });

        const lastReadAt = participant?.lastReadAt;
        const unreadCount = await this.prisma.message.count({
          where: {
            conversationId: conv.id,
            senderId: { not: userId },
            ...(lastReadAt ? { sent_at: { gt: lastReadAt } } : {}),
          },
        });

        return { ...conv, unread_count: unreadCount };
      }),
    );

    return convsWithUnread;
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

    const channels = await this.prisma.channel.findMany({
      where: {
        OR: [
          {
            members: {
              some: { userId },
            },
          },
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

    // Calculate unread counts for channels user is a member of
    const channelsWithUnread = await Promise.all(
      channels.map(async (channel) => {
        const member = await this.prisma.channelMember.findUnique({
          where: {
            channelId_userId: { channelId: channel.id, userId },
          },
        });

        if (!member) return { ...channel, unread_count: 0 };

        const lastReadAt = member.lastReadAt;
        const unreadCount = await this.prisma.message.count({
          where: {
            channelId: channel.id,
            senderId: { not: userId },
            ...(lastReadAt ? { sent_at: { gt: lastReadAt } } : {}),
          },
        });

        return { ...channel, unread_count: unreadCount };
      }),
    );

    return channelsWithUnread;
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

  // ══════════ MARK-AS-READ METHODS ══════════

  async markConversationAsRead(userId: string, conversationId: string) {
    const isParticipant = await this.prisma.userConversation.findUnique({
      where: {
        userId_conversationId: { userId, conversationId },
      },
    });

    if (!isParticipant) {
      throw new BadRequestException('You are not in this conversation');
    }

    await this.prisma.userConversation.update({
      where: {
        userId_conversationId: { userId, conversationId },
      },
      data: { lastReadAt: new Date() },
    });

    return { success: true };
  }

  async markChannelAsRead(userId: string, channelId: string) {
    const member = await this.prisma.channelMember.findUnique({
      where: {
        channelId_userId: { channelId, userId },
      },
    });

    if (!member) {
      throw new BadRequestException('You are not a member of this channel');
    }

    await this.prisma.channelMember.update({
      where: {
        channelId_userId: { channelId, userId },
      },
      data: { lastReadAt: new Date() },
    });

    return { success: true };
  }

  // ══════════ CHANNEL MEMBER MANAGEMENT ══════════

  async getChannelMembers(channelId: string) {
    const channel = await this.prisma.channel.findUnique({
      where: { id: channelId },
    });
    if (!channel) throw new NotFoundException('Channel not found');

    return this.prisma.channelMember.findMany({
      where: { channelId },
      include: {
        channel: false,
      },
    });
  }

  async inviteToChannel(inviterId: string, channelId: string, targetUserId: string) {
    const channel = await this.prisma.channel.findUnique({
      where: { id: channelId },
    });
    if (!channel) throw new NotFoundException('Channel not found');

    // Verify inviter is a member
    const inviter = await this.prisma.channelMember.findUnique({
      where: { channelId_userId: { channelId, userId: inviterId } },
    });
    if (!inviter) {
      throw new ForbiddenException('You are not a member of this channel');
    }

    // Check if target is already a member
    const existing = await this.prisma.channelMember.findUnique({
      where: { channelId_userId: { channelId, userId: targetUserId } },
    });
    if (existing) {
      throw new BadRequestException('User is already a member of this channel');
    }

    // Add the user directly
    const member = await this.prisma.channelMember.create({
      data: { channelId, userId: targetUserId },
    });

    return { success: true, member };
  }

  async leaveChannel(userId: string, channelId: string) {
    const member = await this.prisma.channelMember.findUnique({
      where: { channelId_userId: { channelId, userId } },
    });
    if (!member) {
      throw new BadRequestException('You are not a member of this channel');
    }

    await this.prisma.channelMember.delete({
      where: { channelId_userId: { channelId, userId } },
    });

    return { success: true };
  }
}
