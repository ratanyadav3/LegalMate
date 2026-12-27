import { User } from "./user.model.js";

export const createUser = (data) => User.create(data);

export const findForLogin = (email) =>
  User.findOne({ email }).select("+passwordHash");
