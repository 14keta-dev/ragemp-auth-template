import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    HttpStatus,
    Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';

type ErrorBody = {
    statusCode: number;
    error: string;
    message: string;
    [key: string]: unknown;
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    private readonly logger = new Logger('Exceptions');

    catch(exception: unknown, host: ArgumentsHost) {
        const status = this.resolveStatus(exception);

        const body: ErrorBody =
            status >= 500
                ? { statusCode: status, error: STATUS_CODES[status] ?? 'Error', message: 'Internal server error' }
                : this.clientBody(exception, status);

        const ctx = host.switchToHttp();
        const req = ctx.getRequest<Request & { id?: string }>();
        const res = ctx.getResponse<Response>();

        this.log(status, `${req.method} ${req.path} -> ${status} [${req.id}]`, exception);
        res.status(status).json({ ...body, requestId: req.id });
    }

    private log(status: number, line: string, exception: unknown) {
        if (status >= 500) {
            this.logger.error(line, exception instanceof Error ? exception.stack : String(exception));
        } else {
            this.logger.warn(line);
        }
    }

    private resolveStatus(exception: unknown): number {
        if (exception instanceof HttpException) return exception.getStatus();

        const e = exception as { status?: unknown; statusCode?: unknown } | null;
        const code = e?.statusCode ?? e?.status;
        if (typeof code === 'number' && code >= 400 && code < 500) return code;

        return HttpStatus.INTERNAL_SERVER_ERROR;
    }

    private clientBody(exception: unknown, status: number): ErrorBody {
        const fallbackError = STATUS_CODES[status] ?? 'Error';

        if (!(exception instanceof HttpException)) {
            return { statusCode: status, error: fallbackError, message: fallbackError };
        }

        const response = exception.getResponse();
        if (typeof response === 'string') {
            return { statusCode: status, error: fallbackError, message: response };
        }

        const { error, message, ...extra } = response as {
            error?: string;
            message?: string | string[];
            [key: string]: unknown;
        };

        return {
            ...extra,
            statusCode: status,
            error: error ?? fallbackError,
            message: Array.isArray(message) ? message.join('; ') : (message ?? fallbackError),
        };
    }
}