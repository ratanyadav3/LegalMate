import { ZodError } from "zod";
import AppError from "../utils/AppError.js";

const toAppError = (err) => {
  if (err instanceof AppError) return err;

  if (err instanceof ZodError) {
    const { path, message } = err.issues[0];
    return new AppError(
      400,
      "VALIDATION_ERROR",
      `${path.join(".") || "body"}: ${message}`,
    );
  }

  if (err.type === "entity.parse.failed") {
    return new AppError(400, "INVALID_JSON", "Request body is not valid JSON");
  }

  if (err.type === "entity.too.large") {
    return new AppError(413, "PAYLOAD_TOO_LARGE", "Request body is too large");
  }

  if (err.code === "LIMIT_FILE_SIZE") {
    return new AppError(413, "FILE_TOO_LARGE", "Maximum size is 20 MB");
  }

  if (err.name === "MulterError") {
    return new AppError(400, "INVALID_UPLOAD", err.message);
  }

  return null;
};

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const known = toAppError(err);

  if (!known) console.error(err.stack);

  const { status, code, message } =
    known ?? new AppError(500, "INTERNAL_SERVER_ERROR", "Something went wrong");

  res.status(status).json({ error: { code, message } });
};

export default errorHandler;
