import argon2 from "argon2";
import { createUser, findForLogin } from "../users/user.repository.js";
import AppError from "../../utils/AppError.js";
import { issueTokens } from "./token.service.js";

export async function register({ name, email, password }) {
  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  try {
    const user = await createUser({ name, email, passwordHash });

    // Return only safe fields: create() still includes the hash

    return {
      id: user.id,
      name: user.name,
      email: user.email,
    };
  } catch (error) {
    if (error.code === 11000) {
      // unique index violation

      throw new AppError(409, "EMAIL_TAKEN", "Email is already registered");
    }
    throw error;
  }
}

const dummyHash = await argon2.hash("dummy-password"); // evens out response time

export async function login({ email, password }) {
  const user = await findForLogin(email);
  const ok = await argon2.verify(user?.passwordHash ?? dummyHash, password);
  if (!user || !ok) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Wrong email or password");
  }
  return issueTokens(user.id);
}
