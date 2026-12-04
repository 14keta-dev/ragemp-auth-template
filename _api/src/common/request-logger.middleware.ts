import { Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');
const SKIP = new Set(['/health', '/health/live', '/health/ready']);

export function requestLogger(req: Request, res: Response, next: NextFunction) {
    const incoming = req.headers['x-request-id'];
    const requestId =
        typeof incoming === 'string' && incoming.length <= 128 ? incoming : randomUUID();
    (req as Request & { id: string }).id = requestId;
    res.setHeader('x-request-id', requestId);

    if (SKIP.has(req.path)) return next();

    const start = process.hrtime.bigint();
    res.on('finish', () => {
        const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
        const payload = {
            requestId,
            method: req.method,
            path: req.originalUrl.split('?')[0], 
            status: res.statusCode,
            durationMs: Math.round(durationMs),
            contentLength: res.getHeader('content-length'),
            ip: req.ip,
            userAgent: req.headers['user-agent'],
        };
        const level =
            res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'log';
        logger[level](payload);
    });
    res.on('close', () => {
        if (!res.writableFinished) {
            logger.warn({ requestId, method: req.method, path: req.path, event: 'client_aborted' });
        }
    });
    next();
}