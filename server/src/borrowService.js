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
import { badRequest, conflict, forbidden, notFound } from "./errors.js";

const userSummary = { select: { id: true, email: true, displayName: true } };
const requestInclude = {
  item: true,
  borrower: userSummary,
  reviewer: userSummary,
  returnConfirmedBy: userSummary,
};

const findRequest = async (db, id) => {
  const request = await db.borrowRequest.findUnique({ where: { id } });
  if (!request) throw notFound("Borrow request not found.");
  return request;
};

const findUpdatedRequest = (db, id) =>
  db.borrowRequest.findUniqueOrThrow({ where: { id }, include: requestInclude });

export const createBorrowService = (db, { now = () => new Date() } = {}) => {
  // Derived Sprint 2 fields (BR-10, returnedLate) are computed at read time, never stored.
  const present = (request, at = now()) =>
    request && { ...request, overdue: isOverdue(request, at), returnedLate: isReturnedLate(request) };

  const eventData = (actorId, fromStatus, toStatus) => ({
    actorId, fromStatus, toStatus, createdAt: now(),
  });

  const transition = async (tx, request, actorId, data) => {
    // Claim the old status before touching stock. A competing transition cannot claim it again.
    const updated = await tx.borrowRequest.updateMany({
      where: { id: request.id, status: request.status },
      data,
    });
    if (updated.count !== 1) throw conflict("The request status changed. Refresh and try again.");

    await tx.borrowEvent.create({
      data: { requestId: request.id, ...eventData(actorId, request.status, data.status) },
    });
  };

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

    async listEvents(user, requestId) {
      const request = await findRequest(db, requestId);
      if (user.role === "BORROWER" && request.borrowerId !== user.id) {
        throw forbidden("A borrower may view only their own request history.");
      }

      const events = await db.borrowEvent.findMany({
        where: { requestId },
        select: {
          id: true,
          requestId: true,
          actorId: true,
          fromStatus: true,
          toStatus: true,
          createdAt: true,
          actor: { select: { displayName: true } },
        },
        orderBy: [{ createdAt: "asc" }, { sequence: "asc" }],
      });
      return events.map(({ actor, ...event }) => ({ ...event, actorDisplayName: actor.displayName }));
    },

    async create(user, input) {
      assertPositiveQuantity(input.quantity);
      assertWithinRequestCap(input.quantity); // BR-08 (Lab 7 CR-L7-01), before the due-date rule
      assertDueDateWindow(input.dueDate, now());

      return present(
        await db.$transaction(async (tx) => {
          const item = await tx.item.findUnique({ where: { id: input.itemId } });
          if (!item || !item.active) throw notFound("Active item not found.");
          assertAvailableQuantity(item.availableQuantity, input.quantity);

          return tx.borrowRequest.create({
            data: {
              borrowerId: user.id,
              itemId: item.id,
              quantity: input.quantity,
              purpose: input.purpose.trim(),
              dueAt: dueDateToDueAt(input.dueDate),
              events: { create: eventData(user.id, null, "PENDING") },
            },
            include: requestInclude,
          });
        }),
      );
    },

    async approve(user, requestId) {
      const at = now();
      return present(
        await db.$transaction(async (tx) => {
          const request = await findRequest(tx, requestId);
          assertPending(request.status);
          assertNotPastDue(request.dueAt, at); // BR-11
          assertPositiveQuantity(request.quantity);

          await transition(tx, request, user.id, {
            status: "APPROVED",
            reviewerId: user.id,
            reviewedAt: at,
            rejectionReason: null,
          });
          // Prevent two different requests from allocating the same units.
          const stock = await tx.item.updateMany({
            where: { id: request.itemId, availableQuantity: { gte: request.quantity } },
            data: { availableQuantity: { decrement: request.quantity } },
          });
          if (stock.count !== 1) throw conflict("The requested quantity is not available.");

          return findUpdatedRequest(tx, request.id);
        }),
        at,
      );
    },

    async reject(user, requestId, reason) {
      if (!reason.trim()) throw badRequest("A rejection reason is required.");
      const at = now();
      return present(
        await db.$transaction(async (tx) => {
          const request = await findRequest(tx, requestId);
          assertPending(request.status);

          await transition(tx, request, user.id, {
            status: "REJECTED",
            reviewerId: user.id,
            reviewedAt: at,
            rejectionReason: reason.trim(),
          });
          return findUpdatedRequest(tx, request.id);
        }),
        at,
      );
    },

    // F-08 (FR-06/BR-06 v2.0): the Borrower reports the return; stock is NOT restored here.
    async returnItem(user, requestId) {
      const at = now();
      return present(
        await db.$transaction(async (tx) => {
          const request = await findRequest(tx, requestId);
          // Ownership first (BR-05) keeps the response independent of the request's state (#20).
          assertBorrowerOwnsRequest(request.borrowerId, user.id);
          assertApproved(request.status);

          await transition(tx, request, user.id, { status: "RETURN_REQUESTED", returnRequestedAt: at });
          return findUpdatedRequest(tx, request.id);
        }),
        at,
      );
    },

    // F-08 (BR-06 v2.0, BR-12): the Custodian confirms receipt; stock restored once, atomically.
    async confirmReturn(user, requestId) {
      const at = now();
      return present(
        await db.$transaction(async (tx) => {
          const request = await findRequest(tx, requestId);
          assertReturnRequested(request.status);

          await transition(tx, request, user.id, {
            status: "RETURNED",
            returnedAt: at,
            returnConfirmedById: user.id,
          });
          await tx.item.update({
            where: { id: request.itemId },
            data: { availableQuantity: { increment: request.quantity } },
          });
          return findUpdatedRequest(tx, request.id);
        }),
        at,
      );
    },
  };
};
