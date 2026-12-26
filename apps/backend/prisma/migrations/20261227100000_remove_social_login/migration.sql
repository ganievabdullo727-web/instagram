-- DropIndex
DROP INDEX "User_authId_key";

-- DropIndex
DROP INDEX "User_phone_key";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "authId",
DROP COLUMN "phone",
ALTER COLUMN "email" SET NOT NULL,
ALTER COLUMN "passwordHash" SET NOT NULL;

-- AlterTable
ALTER TABLE "Session" DROP COLUMN "resetUntil";
