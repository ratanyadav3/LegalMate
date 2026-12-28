import { verifyAccess } from "../modules/auth/token.service.js";

export async function authenticate(req, res, next) {
  const token = req.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  req.userId = await verifyAccess(token ?? "");
  next();
}
