import { registerSchema, loginSchema } from "./auth.validation.js";
import * as authService from "./auth.service.js";
import * as tokens from "./token.service.js";
import { env } from "../../config/env.js";

const cookie = {
  httpOnly: true, // JavaScript cannot read it
  secure: env.isProduction, // HTTPS only
  sameSite: "strict", // limits CSRF
  path: "/api/v1/auth",
};

export async function register(req, res) {
  //validate input using zod schema
  const input = registerSchema.parse(req.body);
  const user = await authService.register(input);
  res.status(201).json({ user });
}

function send(res, { accessToken, refreshToken, expiresAt }) {
  res.cookie("refreshToken", refreshToken, { ...cookie, expires: expiresAt });
  res.json({ accessToken });
}

export async function login(req, res) {
  send(res, await authService.login(loginSchema.parse(req.body)));
}

export async function refresh(req, res) {
  send(res, await tokens.rotate(req.cookies.refreshToken));
}

export async function logout(req, res) {
  await tokens.revoke(req.cookies.refreshToken);
  res.clearCookie("refreshToken", cookie).status(204).end();
}
