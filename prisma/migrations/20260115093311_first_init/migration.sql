-- CreateTable
CREATE TABLE "Round" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'CREATED',
    "nonce" TEXT NOT NULL,
    "commitHex" TEXT NOT NULL,
    "serverSeed" TEXT,
    "clientSeed" TEXT NOT NULL,
    "combinedSeed" TEXT NOT NULL,
    "pegMapHash" TEXT NOT NULL,
    "rows" INTEGER NOT NULL DEFAULT 12,
    "dropColumn" INTEGER NOT NULL,
    "binIndex" INTEGER NOT NULL,
    "payoutMultiplier" DOUBLE PRECISION NOT NULL,
    "betCents" INTEGER NOT NULL,
    "pathJson" JSONB NOT NULL,
    "revealedAt" TIMESTAMP(3),

    CONSTRAINT "Round_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Round_status_idx" ON "Round"("status");

-- CreateIndex
CREATE INDEX "Round_createdAt_idx" ON "Round"("createdAt");
