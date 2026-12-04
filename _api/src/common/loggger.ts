import { ConsoleLogger, LogLevel } from '@nestjs/common';
import { env } from '../utils/env.js';

const LEVELS: Record<typeof env.LOG_LEVEL, LogLevel[]> = {
    debug: ['fatal', 'error', 'warn', 'log', 'debug', 'verbose'],
    info: ['fatal', 'error', 'warn', 'log'],
    warn: ['fatal', 'error', 'warn'],
    error: ['fatal', 'error'],
};

export const createLogger = () =>
    new ConsoleLogger({
        json: env.NODE_ENV === 'production',
        colors: env.NODE_ENV !== 'production',
        logLevels: LEVELS[env.LOG_LEVEL],
    });