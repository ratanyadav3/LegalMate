import argon2 from "argon2";
import { createUser, findForLogin } from "../users/user.repository.js";
import AppError from "../../utils/AppError.js";
import { issueTokens } from "./token.service.js";

const passwordOptions = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

const dummyHash = await argon2.hash("dummy-password", passwordOptions);

export async function register({ name, email, password }) {
  const passwordHash = await argon2.hash(password, passwordOptions);

  try {
    const user = await createUser({ name, email, passwordHash });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
    };
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(409, "EMAIL_TAKEN", "Email is already registered");
    }
    throw error;
  }
}

export async function login({ email, password }) {
  const user = await findForLogin(email);
  const passwordHash = user?.passwordHash ?? dummyHash;
  const passwordMatches = await argon2.verify(passwordHash, password);

  if (!user || !passwordMatches) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Wrong email or password");
  }

  return issueTokens(user.id);
}
