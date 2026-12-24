import bcrypt from 'bcrypt';
import { User } from '../models/User.js';
import { env } from '../config/env.js';

export async function seedAdmin() {
  const email = env.ADMIN_EMAIL.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    return existing;
  }

  const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 10);
  return User.create({
    email,
    passwordHash,
    name: env.ADMIN_NAME,
    role: 'admin',
  });
}
