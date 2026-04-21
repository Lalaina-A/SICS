import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ChatService } from '../chat/chat.service';
import { FriendshipStatus } from './friendship-status';

@Injectable()
export class FriendshipService {
  constructor(
    private prisma: PrismaService,
    private readonly chatService: ChatService,
  ) {}

  async sendFriendRequest(senderId: string, receiverId: string) {
    if (senderId === receiverId) {
      throw new BadRequestException('You cannot add yourself as friend');
    }

    const existing = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId },
        ],
      },
    });

    if (existing) {
      throw new BadRequestException('A friend request already exist');
    }

    return this.prisma.friendship.create({
      data: {
        senderId: senderId,
        receiverId,
        status: FriendshipStatus.PENDING,
      },
    });
  }

  async updateFriendshipStatus(
    friendshipId: string,
    userId: string,
    status: FriendshipStatus
  ) {
    const friendship = await this.prisma.friendship.findUnique({
      where: { id: friendshipId },
    });

    if (!friendship) {
      throw new NotFoundException('Request not found');
    }

    const shouldDeleteRequest =
      status === FriendshipStatus.BLOCKED || status === FriendshipStatus.REJECTED;

    if (shouldDeleteRequest) {
      if (friendship.senderId !== userId && friendship.receiverId !== userId) {
        throw new BadRequestException('Not allowed');
      }

      const deletedFriendship = await this.prisma.friendship.delete({
        where: { id: friendshipId },
      });

      return { friendship: deletedFriendship, conversation: null };
    }

    if (friendship.receiverId !== userId && status === FriendshipStatus.ACCEPTED) {
      throw new BadRequestException('Not allowed');
    }

    const updatedFriendship = await this.prisma.friendship.update({
      where: { id: friendshipId },
      data: { status },
    });

    if (FriendshipStatus.ACCEPTED !== status) {
      return { friendship: updatedFriendship, conversation: null };
    }

    const senderId = friendship.senderId;
    const receiverId = friendship.receiverId;

    const existingConversation = await this.prisma.conversation.findFirst({
      where: {
        AND: [
          {
            participants: {
              some: { userId: senderId },
            },
          },
          {
            participants: {
              some: { userId: receiverId },
            },
          },
        ],
      },
      include: { participants: true },
    });

    if (existingConversation) {
      return {
        friendship: updatedFriendship,
        conversation: existingConversation,
      };
    }

    const conversation = await this.chatService.createConversation([
      senderId,
      receiverId,
    ]);

    return {
      friendship: updatedFriendship,
      conversation,
    };
  }

  async getAllRelationships(userId: string) {
    return this.prisma.friendship.findMany({
      where: {
        OR: [
          { senderId: userId },
          { receiverId: userId },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getFriends(userId: string) {
    return this.prisma.friendship.findMany({
      where: {
        OR: [
          { senderId: userId, status: FriendshipStatus.ACCEPTED },
          { receiverId: userId, status: FriendshipStatus.ACCEPTED },
        ],
      },
    });
  }

  async getPendingRequests(userId: string) {
    return this.prisma.friendship.findMany({
      where: {
        receiverId: userId,
        status: FriendshipStatus.PENDING,
      },
    });
  }

  async removeFriend(friendshipId: string, userId: string) {
    const friendship = await this.prisma.friendship.findUnique({
      where: { id: friendshipId },
    });

    if (!friendship) {
      throw new NotFoundException('Friendship not found');
    }

    if (friendship.senderId !== userId && friendship.receiverId !== userId) {
      throw new BadRequestException('Not allowed');
    }

    return this.prisma.friendship.delete({
      where: { id: friendshipId },
    });
  }
}