import { env } from "../../config/env.js";
import * as tokens from "./token.service.js";
import * as authService from "./auth.service.js";
import { loginSchema, registerSchema } from "./auth.validation.js";

const cookie = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "strict",
  path: "/api/v1/auth",
};

function send(res, { accessToken, refreshToken, expiresAt }) {
  res.cookie("refreshToken", refreshToken, { ...cookie, expires: expiresAt });
  res.json({ accessToken });
}

export async function register(req, res) {
  const input = registerSchema.parse(req.body);
  const user = await authService.register(input);
  res.status(201).json({ user });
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
