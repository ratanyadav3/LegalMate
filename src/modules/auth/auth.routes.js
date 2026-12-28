import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import AppError from "../../utils/AppError.js";
import { login, logout, refresh, register } from "./auth.controller.js";

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  handler: (req, res, next) =>
    next(new AppError(429, "RATE_LIMITED", "Too many attempts, try later")),
});

export const authRouter = Router();

authRouter.post("/register", limiter, register);
authRouter.post("/login", limiter, login);
authRouter.post("/refresh", refresh);
authRouter.post("/logout", logout);
