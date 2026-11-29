import {
  assertApproved,
  assertAvailableQuantity,
  assertBorrowerOwnsRequest,
  assertNotPastDue,
  assertPending,
  assertPositiveQuantity,
  assertReturnRequested,
  assertWithinRequestCap,
} from "./domain/borrowRules.js";
import { assertDueDateWindow, dueDateToDueAt, isOverdue, isReturnedLate } from "./domain/dueDates.js";
import { badRequest, notFound } from "./errors.js";

const userSummary = { select: { id: true, email: true, displayName: true } };
const requestInclude = {
  item: true,
  borrower: userSummary,
  reviewer: userSummary,
  returnConfirmedBy: userSummary,
};

export const createBorrowService = (db, { now = () => new Date() } = {}) => {
  // Derived Sprint 2 fields (BR-10, returnedLate) are computed at read time, never stored.
  const present = (request, at = now()) =>
    request && { ...request, overdue: isOverdue(request, at), returnedLate: isReturnedLate(request) };

  return {
    async listForUser(user) {
      const requests = await db.borrowRequest.findMany({
        where: user.role === "BORROWER" ? { borrowerId: user.id } : undefined,
        include: requestInclude,
        orderBy: { requestedAt: "desc" },
      });
      const at = now();
      return requests.map((request) => present(request, at));
    },

    // F-07 FR-09 / AC-DUE-04: all borrowers' overdue loans, oldest due first.
    async listOverdue() {
      const at = now();
      const requests = await db.borrowRequest.findMany({
        where: { status: "APPROVED", dueAt: { lt: at } },
        include: requestInclude,
        orderBy: { dueAt: "asc" },
      });
      return requests.map((request) => present(request, at));
    },

    async create(user, input) {
      assertPositiveQuantity(input.quantity);
      assertWithinRequestCap(input.quantity); // BR-08 (Lab 7 CR-L7-01), before the due-date rule
      assertDueDateWindow(input.dueDate, now());
      const item = await db.item.findUnique({ where: { id: input.itemId } });
      if (!item || !item.active) throw notFound("Active item not found.");
      assertAvailableQuantity(item.availableQuantity, input.quantity);

      return present(
        await db.borrowRequest.create({
          data: {
            borrowerId: user.id,
            itemId: item.id,
            quantity: input.quantity,
            purpose: input.purpose.trim(),
            dueAt: dueDateToDueAt(input.dueDate),
          },
          include: requestInclude,
        }),
      );
    },

    async approve(user, requestId) {
      const at = now();
      return present(
        await db.$transaction(async (tx) => {
          const request = await tx.borrowRequest.findUnique({
            where: { id: requestId },
            include: { item: true },
          });
          if (!request) throw notFound("Borrow request not found.");
          assertPending(request.status);
          assertNotPastDue(request.dueAt, at); // BR-11
          assertAvailableQuantity(request.item.availableQuantity, request.quantity);

          await tx.item.update({
            where: { id: request.itemId },
            data: { availableQuantity: { decrement: request.quantity } },
          });
          return tx.borrowRequest.update({
            where: { id: request.id },
            data: {
              status: "APPROVED",
              reviewerId: user.id,
              reviewedAt: at,
              rejectionReason: null,
            },
            include: requestInclude,
          });
        }),
        at,
      );
    },

    async reject(user, requestId, reason) {
      if (!reason.trim()) throw badRequest("A rejection reason is required.");
      const request = await db.borrowRequest.findUnique({ where: { id: requestId } });
      if (!request) throw notFound("Borrow request not found.");
      assertPending(request.status);

      return present(
        await db.borrowRequest.update({
          where: { id: request.id },
          data: {
            status: "REJECTED",
            reviewerId: user.id,
            reviewedAt: now(),
            rejectionReason: reason.trim(),
          },
          include: requestInclude,
        }),
      );
    },

    // F-08 (FR-06/BR-06 v2.0): the Borrower reports the return; stock is NOT restored here.
    async returnItem(user, requestId) {
      const request = await db.borrowRequest.findUnique({ where: { id: requestId } });
      if (!request) throw notFound("Borrow request not found.");
      // Ownership first (BR-05): a non-owner must not learn the request's state (#20).
      assertBorrowerOwnsRequest(request.borrowerId, user.id);
      assertApproved(request.status);

      const at = now();
      return present(
        await db.borrowRequest.update({
          where: { id: request.id },
          data: { status: "RETURN_REQUESTED", returnRequestedAt: at },
          include: requestInclude,
        }),
        at,
      );
    },

    // F-08 (BR-06 v2.0, BR-12): the Custodian confirms receipt; stock restored once, atomically.
    async confirmReturn(user, requestId) {
      const at = now();
      return present(
        await db.$transaction(async (tx) => {
          const request = await tx.borrowRequest.findUnique({ where: { id: requestId } });
          if (!request) throw notFound("Borrow request not found.");
          assertReturnRequested(request.status);

          await tx.item.update({
            where: { id: request.itemId },
            data: { availableQuantity: { increment: request.quantity } },
          });
          // The status filter makes the transition conditional: if a concurrent confirmation won,
          // Prisma raises P2025, the transaction (including the increment above) rolls back -> 409.
          try {
            return await tx.borrowRequest.update({
              where: { id: request.id, status: "RETURN_REQUESTED" },
              data: { status: "RETURNED", returnedAt: at, returnConfirmedById: user.id },
              include: requestInclude,
            });
          } catch (error) {
            if (error?.code === "P2025") assertReturnRequested("RETURNED");
            throw error;
          }
        }),
        at,
      );
    },
  };
};
