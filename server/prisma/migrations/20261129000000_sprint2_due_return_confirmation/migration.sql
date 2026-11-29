-- Sprint 2: F-07 due dates / overdue view, F-08 custodian return confirmation (Issues #26, #27).
-- Additive only: existing Sprint 1 rows keep NULL in the new columns.

-- AlterEnum
ALTER TYPE "BorrowStatus" ADD VALUE 'RETURN_REQUESTED' BEFORE 'RETURNED';

-- AlterTable
ALTER TABLE "BorrowRequest" ADD COLUMN "dueAt" TIMESTAMP(3),
ADD COLUMN "returnRequestedAt" TIMESTAMP(3),
ADD COLUMN "returnConfirmedById" TEXT;

-- CreateIndex
CREATE INDEX "BorrowRequest_status_dueAt_idx" ON "BorrowRequest"("status", "dueAt");

-- AddForeignKey
ALTER TABLE "BorrowRequest" ADD CONSTRAINT "BorrowRequest_returnConfirmedById_fkey" FOREIGN KEY ("returnConfirmedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
