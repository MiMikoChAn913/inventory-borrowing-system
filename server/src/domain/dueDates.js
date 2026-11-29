// Sprint 2 F-07 due-date rules (contract docs/sprints/sprint-2/contract.md, BR-09/BR-10).
import { badRequest } from "../errors.js";

export const MAX_LOAN_DAYS = 14;
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000; // Asia/Bangkok has no daylight saving time.
const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Calendar date "YYYY-MM-DD" in Bangkok for the given instant.
export const bangkokToday = (now) => new Date(now.getTime() + BANGKOK_OFFSET_MS).toISOString().slice(0, 10);

// Returns UTC midnight of a valid calendar date, or null for malformed/impossible dates.
const parseCalendarDate = (value) => {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return null;
  return parsed;
};

export const assertDueDateWindow = (dueDate, now) => {
  const due = parseCalendarDate(dueDate);
  if (!due) throw badRequest("Due date must be a valid date in YYYY-MM-DD format.");
  const days = Math.round((due.getTime() - parseCalendarDate(bangkokToday(now)).getTime()) / DAY_MS);
  if (days < 0) throw badRequest("Due date cannot be in the past.");
  if (days > MAX_LOAN_DAYS) throw badRequest(`Due date must be within ${MAX_LOAN_DAYS} days.`);
};

// End of the due date in Bangkok: 23:59:59.999 +07:00.
export const dueDateToDueAt = (dueDate) => new Date(`${dueDate}T23:59:59.999+07:00`);

export const isOverdue = (request, now) =>
  request.status === "APPROVED" && request.dueAt != null && new Date(request.dueAt) < now;

export const isReturnedLate = (request) =>
  request.status === "RETURNED" &&
  request.dueAt != null &&
  request.returnRequestedAt != null &&
  new Date(request.returnRequestedAt) > new Date(request.dueAt);
