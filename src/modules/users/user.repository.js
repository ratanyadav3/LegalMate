import { User } from './user.model.js';

export const createUser = (data) => User.create(data);