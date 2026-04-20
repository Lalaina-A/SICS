-- CreateEnum for MessageType
CREATE TYPE "MessageType" AS ENUM ('TEXT', 'CITATION', 'GAP_NOTIFICATION', 'SYSTEM');

-- CreateTable for Channel
CREATE TABLE "Channel" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_private" BOOLEAN NOT NULL DEFAULT false,
    "clearance_required" INTEGER NOT NULL DEFAULT 1,
    "created_by_user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Channel_pkey" PRIMARY KEY ("id")
);

-- CreateTable for ChannelMember
CREATE TABLE "ChannelMember" (
    "channel_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChannelMember_pkey" PRIMARY KEY ("channel_id","user_id")
);

-- CreateTable for GapNotification
CREATE TABLE "GapNotification" (
    "id" TEXT NOT NULL,
    "channel_id" TEXT NOT NULL,
    "gap_id" TEXT NOT NULL,
    "theme" TEXT NOT NULL,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GapNotification_pkey" PRIMARY KEY ("id")
);

-- Drop GlobalMessage table (not part of SICS schema)
DROP TABLE IF EXISTS "GlobalMessage";

-- Alter Message table to support both channels and conversations
ALTER TABLE "Message" 
ADD COLUMN "channel_id" TEXT,
ADD COLUMN "type" "MessageType" NOT NULL DEFAULT 'TEXT',
ADD COLUMN "citation_data" JSONB;

-- Make conversation_id nullable in messages for channel support
ALTER TABLE "Message" ALTER COLUMN "conversation_id" DROP NOT NULL;

-- Add foreign key constraint for channel_id in messages
ALTER TABLE "Message" ADD CONSTRAINT "Message_channel_id_fkey" 
FOREIGN KEY ("channel_id") REFERENCES "Channel" ("id") ON DELETE CASCADE;

-- Add foreign key constraints for new tables
ALTER TABLE "ChannelMember" ADD CONSTRAINT "ChannelMember_channel_id_fkey" 
FOREIGN KEY ("channel_id") REFERENCES "Channel" ("id") ON DELETE CASCADE;

ALTER TABLE "GapNotification" ADD CONSTRAINT "GapNotification_channel_id_fkey" 
FOREIGN KEY ("channel_id") REFERENCES "Channel" ("id") ON DELETE CASCADE;

-- Create indexes for performance
CREATE INDEX "Channel_clearance_required_idx" ON "Channel"("clearance_required");
CREATE INDEX "Message_sender_id_idx" ON "Message"("sender_id");
CREATE INDEX "Message_channel_id_idx" ON "Message"("channel_id");
CREATE INDEX "Message_conversation_id_idx" ON "Message"("conversation_id");
CREATE INDEX "GapNotification_channel_id_idx" ON "GapNotification"("channel_id");


