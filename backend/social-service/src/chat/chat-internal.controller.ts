import { Controller, Post, Body, HttpException, HttpStatus, Headers } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatGateway } from './chat.gateway';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';

interface GapNotificationPayload {
  gap_id: string;
  theme: string;
  channelId: string;
}

/**
 * Internal controller for chat operations called by other services (e.g., admin-service)
 * These endpoints bypass user authentication but require an internal service token
 */
@Controller('internal/chat')
export class ChatInternalController {
  constructor(
    private readonly chatService: ChatService,
    private readonly chatGateway: ChatGateway,
    private readonly prismaService: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Verify internal service authorization
   * Services should send Authorization header with value from INTERNAL_SERVICE_TOKEN env var
   */
  private verifyInternalAuth(authHeader: string | undefined): void {
    const internalToken = this.configService.get<string>('INTERNAL_SERVICE_TOKEN');
    if (!internalToken || !authHeader || authHeader !== `Bearer ${internalToken}`) {
      throw new HttpException(
        'Unauthorized: invalid or missing internal service token',
        HttpStatus.UNAUTHORIZED,
      );
    }
  }

  /**
   * Emit a gap notification to a channel via WebSocket
   * Called by admin-service when a gap is detected/resolved
   * POST /internal/chat/gap-notify
   * Authorization: Bearer <INTERNAL_SERVICE_TOKEN>
   */
  @Post('gap-notify')
  async emitGapNotification(
    @Headers('authorization') authHeader: string,
    @Body() payload: GapNotificationPayload,
  ) {
    try {
      // Verify internal service authorization
      this.verifyInternalAuth(authHeader);

      const { gap_id, theme, channelId } = payload;

      if (!gap_id || !theme || !channelId) {
        throw new Error('gap_id, theme, and channelId are required');
      }

      // Store the gap notification in database
      const gapNotification = await this.prismaService.gapNotification.create({
        data: {
          gap_id,
          theme,
          channelId,
        },
      });

      // Emit to all users in the channel via WebSocket
      await this.chatGateway.emitGapNotificationToChannel(channelId, gapNotification);

      return {
        success: true,
        message: 'Gap notification emitted to channel',
        gapNotification,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        error instanceof Error ? error.message : 'Failed to emit gap notification',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * Health check endpoint for internal service communication
   */
  @Post('health')
  health() {
    return { status: 'ok', service: 'chat' };
  }
}
