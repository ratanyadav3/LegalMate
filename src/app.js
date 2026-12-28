import express from "express";
import cookieParser from "cookie-parser";
import errorHandler from "./middleware/errorHandler.js";
import AppError from "./utils/AppError.js";

const app = express();

app.use(express.json());
app.use(cookieParser());

import { documentRouter } from "./modules/documents/document.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/documents", documentRouter);

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.use((req, res, next) =>
  next(new AppError(404, "NOT_FOUND", "Route not found")),
);

app.use(errorHandler);

export { app };
