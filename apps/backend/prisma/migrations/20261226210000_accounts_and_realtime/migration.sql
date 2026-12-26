-- AlterTable
ALTER TABLE "ClearedChat" ADD COLUMN     "hidden" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "resetUntil" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "User" ALTER COLUMN "email" DROP NOT NULL;

-- Паёмҳои калони Socket.IO (аз 8 КБ зиёд) байни серверҳо аз ҳамин ҷо мегузаранд.
CREATE TABLE IF NOT EXISTS "socket_io_attachments" (
    "id" BIGSERIAL UNIQUE,
    "created_at" TIMESTAMPTZ DEFAULT NOW(),
    "payload" BYTEA
);