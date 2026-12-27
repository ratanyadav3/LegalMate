import express from "express";
import errorHandler from "./middleware/errorHandler.js";
import AppError from "./utils/AppError.js";

const app = express();

app.use(express.json());

app.get("/health", (req, res) => res.json({ status: "ok" }));




//routes import
import { authRouter } from './modules/auth/auth.routes.js';

//routes declration
app.use('/api/v1/auth', authRouter);


// Runs only if no route above matched
app.use((req, res, next) =>
  next(new AppError(404, "NOT_FOUND", "Route not found")),
);

app.use(errorHandler);

export { app };
