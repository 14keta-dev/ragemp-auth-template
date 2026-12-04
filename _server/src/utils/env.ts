import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

const result = dotenv.config({
    path: path.resolve(process.cwd(), '_server/.env'),
});
if (result.error) console.error('dotenv failed:', result.error.message);

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    SERVER_KEY: z.string().min(1),
    API_URL: z.string().default('http://127.0.0.1:3001'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    const issues = parsed.error.issues
        .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
        .join('\n');
    throw new Error(`Invalid environment variables:\n${issues}`);
}

export const env = { ...parsed.data };
export type Env = typeof env;