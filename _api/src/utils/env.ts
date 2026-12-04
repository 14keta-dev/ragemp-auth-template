import 'dotenv/config';
import { z } from 'zod';

const envSchema = z
    .object({
        DATABASE_URL: z.string().url(),
        NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
        PORT: z.coerce.number().int().positive().default(3001),
        DB_POOL_MAX: z.coerce.number().int().positive().default(10),
        DB_STATEMENT_TIMEOUT_MS: z.coerce.number().int().positive().default(15_000),
        LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).optional(),
        CORS_ORIGINS: z
            .string()
            .default('')
            .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean)),
        TRUST_PROXY: z.coerce.number().int().min(0).default(1),
        SERVICE_ID: z.string().default('nest-typescript-starter'),
        OBSERVE_APP_KEY: z.string().default(''),
        OBSERVE_APP_SECRET: z.string().default(''),
        MAIL_HOST: z.string().default('localhost'),
        MAIL_PORT: z.coerce.number().int().positive().default(1025),
        MAIL_FROM: z.string().default('Keta super rp server <no-reply@localhost>'),
        SERVER_KEY: z.string()
    })
    .superRefine((e, ctx) => {
        if (e.NODE_ENV === 'production') {
            for (const k of ['OBSERVE_APP_KEY', 'OBSERVE_APP_SECRET'] as const) {
                if (!e[k]) {
                    ctx.addIssue({ code: 'custom', path: [k], message: 'required in production' });
                }
            }
        }
    });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    const issues = parsed.error.issues
        .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
        .join('\n');
    throw new Error(`Invalid environment variables:\n${issues}`);
}

export const env = {
    ...parsed.data,
    LOG_LEVEL:
        parsed.data.LOG_LEVEL ?? (parsed.data.NODE_ENV === 'production' ? 'info' : 'debug'),
};
export type Env = typeof env;