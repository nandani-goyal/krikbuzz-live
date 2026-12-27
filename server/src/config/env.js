import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/krikbuzz-live'),
  JWT_SECRET: z.string().min(1).default('dev-secret-change-in-prod'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  ADMIN_EMAIL: z.string().email().default('admin@krikbuzz.local'),
  ADMIN_PASSWORD: z.string().min(6).default('admin123456'),
  ADMIN_NAME: z.string().min(1).default('Admin'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().min(1).default('gemini-3.5-flash-lite'),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().min(1).default('llama-3.1-8b-instant'),
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().default('mailto:admin@krikbuzz.local'),
  REDIS_URL: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
