import { unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import multer from "multer";
import { z } from "zod";
import * as service from "./document.service.js";
import { authenticate } from "../../middleware/authenticate.js";
import AppError from "../../utils/AppError.js";

const receive = multer({
  dest: tmpdir(),
  defParamCharset: "utf8",
  limits: { fileSize: 20 * 1024 * 1024, files: 1, fields: 1 },
});

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => req.userId,
  handler: (req, res, next) =>
    next(new AppError(429, "RATE_LIMITED", "Too many uploads")),
});

const bodySchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
});

export const documentRouter = Router();
documentRouter.use(authenticate);

documentRouter.post("/", limiter, receive.single("file"), async (req, res) => {
  if (!req.file) {
    throw new AppError(400, "FILE_MISSING", "Attach a file");
  }
  try {
    const { title } = bodySchema.parse(req.body);
    const result = await service.upload(req.userId, req.file, title);
    res.status(202).json(result);
  } finally {
    await unlink(req.file.path).catch(() => {});
  }
});

documentRouter.get("/:id", async (req, res) => {
  res.json(await service.getOne(req.userId, req.params.id));
});

const listSchema = z.object({
  cursor: z
    .string()
    .regex(/^[a-f\d]{24}$/i)
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

documentRouter.get("/", async (req, res) => {
  res.json(await service.list(req.userId, listSchema.parse(req.query)));
});

documentRouter.delete("/:id", async (req, res) => {
  await service.remove(req.userId, req.params.id);
  res.status(202).end();
});
