import { z } from 'zod';

const Env = z.object({
  PORT: z.coerce.number().default(4000),
  ALLOWED_ORIGINS: z.string().default('http://127.0.0.1:5173,http://localhost:5173'),
  JWT_SECRET: z.string().min(8).default('dev-only-change-me'),
});

export const env = Env.parse(process.env);
export const allowedOrigins = env.ALLOWED_ORIGINS.split(',').map(s => s.trim());
