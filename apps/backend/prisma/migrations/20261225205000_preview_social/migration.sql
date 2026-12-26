CREATE TABLE "PreviewNote" (
    "userId" UUID NOT NULL,
    "text" VARCHAR(60) NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "PreviewNote_pkey" PRIMARY KEY ("userId"),
    CONSTRAINT "PreviewNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "PreviewHighlight" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "title" VARCHAR(40) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PreviewHighlight_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PreviewHighlight_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "PreviewHighlightStory" (
    "highlightId" UUID NOT NULL,
    "storyId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    CONSTRAINT "PreviewHighlightStory_pkey" PRIMARY KEY ("highlightId", "storyId"),
    CONSTRAINT "PreviewHighlightStory_highlightId_fkey" FOREIGN KEY ("highlightId") REFERENCES "PreviewHighlight"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PreviewHighlightStory_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "PreviewNote_expiresAt_idx" ON "PreviewNote"("expiresAt");
CREATE INDEX "PreviewHighlight_ownerId_createdAt_idx" ON "PreviewHighlight"("ownerId", "createdAt");
CREATE INDEX "PreviewHighlightStory_storyId_idx" ON "PreviewHighlightStory"("storyId");
