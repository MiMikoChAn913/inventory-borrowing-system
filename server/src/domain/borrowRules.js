import { badRequest, conflict, forbidden } from "../errors.js";

export const assertPositiveQuantity = (quantity) => {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw badRequest("Quantity must be a positive whole number.");
  }
};

// BR-08 (contract v1.1, CR-L7-01): creation-only cap. Do not call this from approval or
// return, so requests stored before v1.1 with more than 3 units keep their lifecycle.
export const MAX_NEW_REQUEST_QUANTITY = 3;

export const assertWithinRequestCap = (quantity) => {
  if (quantity > MAX_NEW_REQUEST_QUANTITY) {
    throw badRequest(`A new request may contain at most ${MAX_NEW_REQUEST_QUANTITY} units.`);
  }
};

export const assertAvailableQuantity = (available, requested) => {
  assertPositiveQuantity(requested);
  if (available < requested) {
    throw conflict("The requested quantity is not available.");
  }
};

export const assertPending = (status) => {
  if (status !== "PENDING") {
    throw conflict("Only a pending request can be reviewed.");
  }
};

export const assertApproved = (status) => {
  if (status !== "APPROVED") {
    throw conflict("Only an approved request can be returned.");
  }
};

// Sprint 2 F-08 (BR-06 v2.0): only a reported return can be confirmed.
export const assertReturnRequested = (status) => {
  if (status !== "RETURN_REQUESTED") {
    throw conflict("Only a return awaiting confirmation can be confirmed.");
  }
};

// Sprint 2 F-07 x F-04 (BR-11): a request whose due date has passed cannot be approved.
export const assertNotPastDue = (dueAt, now) => {
  if (dueAt != null && new Date(dueAt) < now) {
    throw conflict("The due date of this request has passed; it cannot be approved.");
  }
};

export const assertBorrowerOwnsRequest = (requestBorrowerId, currentUserId) => {
  if (requestBorrowerId !== currentUserId) {
    throw forbidden("A borrower may return only their own request.");
  }
};
