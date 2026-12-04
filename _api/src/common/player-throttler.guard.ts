import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class PlayerThrottlerGuard extends ThrottlerGuard {
    protected async getTracker(req: Record<string, any>): Promise<string> {
        return String(
            req.auth?.accountId ??
            req.body?.rockstarId ??
            req.body?.accountId ??
            req.params?.rockstarId ??
            req.params?.accountId ??
            req.ip,
        );
    }
}