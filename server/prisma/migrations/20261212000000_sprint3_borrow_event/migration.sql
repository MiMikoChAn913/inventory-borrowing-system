-- F-10: record new transitions without fabricating events for existing requests.
CREATE TABLE "BorrowEvent" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "fromStatus" "BorrowStatus",
    "toStatus" "BorrowStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sequence" BIGSERIAL NOT NULL,

    CONSTRAINT "BorrowEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BorrowEvent_sequence_key" ON "BorrowEvent"("sequence");
CREATE INDEX "BorrowEvent_requestId_createdAt_sequence_idx" ON "BorrowEvent"("requestId", "createdAt", "sequence");

ALTER TABLE "BorrowEvent" ADD CONSTRAINT "BorrowEvent_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "BorrowRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "BorrowEvent" ADD CONSTRAINT "BorrowEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
