-- AlterTable
ALTER TABLE "User" ADD COLUMN     "onlineAt" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "LiveViewer" (
    "liveId" UUID NOT NULL,
    "userId" UUID NOT NULL,

    CONSTRAINT "LiveViewer_pkey" PRIMARY KEY ("liveId","userId")
);

-- AddForeignKey
ALTER TABLE "LiveViewer" ADD CONSTRAINT "LiveViewer_liveId_fkey" FOREIGN KEY ("liveId") REFERENCES "Live"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LiveViewer" ADD CONSTRAINT "LiveViewer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
