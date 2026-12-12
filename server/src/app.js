import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import {
  clearCookieOptions,
  cookieOptions,
  createAuth,
  requireRole,
  SESSION_COOKIE,
} from "./auth.js";
import { createBorrowService } from "./borrowService.js";
import { buildUtilizationReport, formatUtilizationCsv } from "./domain/reports.js";
import { AppError } from "./errors.js";

const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(8).max(128),
});
const itemSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(500),
  totalQuantity: z.number().int().min(1).max(10000),
});
const requestSchema = z.object({
  itemId: z.uuid(),
  quantity: z.number().int().min(1).max(1000),
  purpose: z.string().trim().min(3).max(500),
  // Sprint 2 F-07 (BR-09): format here; the today..today+14 window is a domain rule in the service.
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Due date must use YYYY-MM-DD."),
});
// Sprint 3 F-09 (FR-10): optional catalogue search text.
const itemQuerySchema = z.object({ q: z.string().trim().max(100).optional() });
const rejectionSchema = z.object({ reason: z.string().trim().min(3).max(500) });

const parse = (schema, body) => {
  const result = schema.safeParse(body);
  if (!result.success) {
    const message = result.error.issues.map((issue) => issue.message).join("; ");
    throw new AppError(400, "VALIDATION_ERROR", message);
  }
  return result.data;
};

export const createApp = (db, { now } = {}) => {
  const app = express();
  const auth = createAuth(db);
  const borrowService = createBorrowService(db, now ? { now } : undefined);

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  // Part E: identify the deployed build (commit baked in at image build, Cloud Run revision at runtime).
  app.get("/api/version", (_req, res) =>
    res.json({ commit: process.env.APP_COMMIT ?? "unknown", revision: process.env.K_REVISION ?? null }),
  );
  app.get("/api/ready", async (_req, res) => {
    await db.$queryRaw`SELECT 1`;
    res.json({ status: "ready", db: "connected" });
  });

  app.post("/api/auth/login", async (req, res) => {
    const input = parse(loginSchema, req.body);
    const result = await auth.login(input.email, input.password);
    res.cookie(SESSION_COOKIE, result.token, cookieOptions(result.expiresAt));
    res.json({ user: result.user });
  });
  app.post("/api/auth/logout", async (req, res) => {
    await auth.logout(req.cookies[SESSION_COOKIE]);
    res.clearCookie(SESSION_COOKIE, clearCookieOptions);
    res.status(204).end();
  });

  const authenticated = async (req, _res, next) => {
    try {
      req.user = await auth.authenticate(req.cookies[SESSION_COOKIE]);
      next();
    } catch (error) {
      next(error);
    }
  };

  app.get("/api/auth/me", authenticated, (req, res) => res.json({ user: req.user }));

  app.get("/api/items", authenticated, async (req, res) => {
    const { q } = parse(itemQuerySchema, req.query);
    const search = q
      ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] }
      : {};
    const items = await db.item.findMany({ where: { active: true, ...search }, orderBy: { name: "asc" } });
    res.json({ items });
  });

  const getUtilizationReport = async () => {
    // Keep stock and loan status on the same snapshot when a transition updates both.
    const [items, requests] = await db.$transaction(async (tx) => {
      const activeItems = await tx.item.findMany({ where: { active: true }, orderBy: { name: "asc" } });
      const itemRequests = await tx.borrowRequest.findMany({
        where: { itemId: { in: activeItems.map((item) => item.id) } },
        select: { itemId: true, status: true, quantity: true, dueAt: true },
      });
      return [activeItems, itemRequests];
    }, { isolationLevel: "RepeatableRead" });
    return buildUtilizationReport(items, requests, now ? now() : new Date());
  };

  // Sprint 3 F-09 (FR-11, BR-13): both representations use the same report and permissions.
  app.get("/api/reports/utilization", authenticated, requireRole("CUSTODIAN"), async (_req, res) => {
    res.set("Cache-Control", "private, no-store").json(await getUtilizationReport());
  });
  app.get("/api/reports/utilization.csv", authenticated, requireRole("CUSTODIAN"), async (_req, res) => {
    const report = await getUtilizationReport();
    res.attachment("borrowbox-utilization.csv").type("text/csv").set("Cache-Control", "private, no-store");
    res.send(formatUtilizationCsv(report));
  });
  app.post("/api/items", authenticated, requireRole("CUSTODIAN"), async (req, res) => {
    const input = parse(itemSchema, req.body);
    const item = await db.item.create({
      data: { ...input, availableQuantity: input.totalQuantity },
    });
    res.status(201).json({ item });
  });

  app.get("/api/borrow-requests", authenticated, async (req, res) => {
    const requests = await borrowService.listForUser(req.user);
    res.json({ requests });
  });
  app.get(
    "/api/borrow-requests/overdue",
    authenticated,
    requireRole("CUSTODIAN"),
    async (_req, res) => {
      const requests = await borrowService.listOverdue();
      res.json({ requests });
    },
  );
  app.get("/api/borrow-requests/:id/events", authenticated, requireRole("BORROWER", "CUSTODIAN"), async (req, res) => {
    const events = await borrowService.listEvents(req.user, req.params.id);
    res.set("Cache-Control", "private, no-store").json({ events });
  });
  app.post(
    "/api/borrow-requests",
    authenticated,
    requireRole("BORROWER"),
    async (req, res) => {
      const request = await borrowService.create(req.user, parse(requestSchema, req.body));
      res.status(201).json({ request });
    },
  );
  app.post(
    "/api/borrow-requests/:id/approve",
    authenticated,
    requireRole("CUSTODIAN"),
    async (req, res) => {
      const request = await borrowService.approve(req.user, req.params.id);
      res.json({ request });
    },
  );
  app.post(
    "/api/borrow-requests/:id/reject",
    authenticated,
    requireRole("CUSTODIAN"),
    async (req, res) => {
      const input = parse(rejectionSchema, req.body);
      const request = await borrowService.reject(req.user, req.params.id, input.reason);
      res.json({ request });
    },
  );
  app.post(
    "/api/borrow-requests/:id/return",
    authenticated,
    requireRole("BORROWER"),
    async (req, res) => {
      const request = await borrowService.returnItem(req.user, req.params.id);
      res.json({ request });
    },
  );

  app.post(
    "/api/borrow-requests/:id/confirm-return",
    authenticated,
    requireRole("CUSTODIAN"),
    async (req, res) => {
      const request = await borrowService.confirmReturn(req.user, req.params.id);
      res.json({ request });
    },
  );

  const publicDir = fileURLToPath(new URL("../public", import.meta.url));
  const indexFile = path.join(publicDir, "index.html");
  if (existsSync(indexFile)) {
    app.use(express.static(publicDir));
    app.use((req, res, next) => {
      if (req.method !== "GET" || req.path.startsWith("/api/")) return next();
      res.sendFile(indexFile);
    });
  }

  app.use((req, res) => res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found." } }));
  app.use((error, _req, res, _next) => {
    if (error instanceof AppError) {
      return res.status(error.status).json({ error: { code: error.code, message: error.message } });
    }
    console.error(error);
    return res.status(500).json({
      error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred." },
    });
  });

  return app;
};
