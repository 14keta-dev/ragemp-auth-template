import { renderVerifyEmail } from '@/utils';
import { ISendMailOptions, MailerService } from '@nestjs-modules/mailer';
import { Injectable, Logger } from '@nestjs/common';
import { setTimeout as sleep } from 'node:timers/promises';

const MAX_ATTEMPTS = 3;
const BASE_DELAY_MS = 500;

const TRANSIENT_CODES = new Set([
    'ECONNECTION',
    'ECONNREFUSED',
    'ECONNRESET',
    'ETIMEDOUT',
    'ESOCKET',
    'EDNS',
    'EAI_AGAIN',
]);

function isTransient(err: any): boolean {
    if (TRANSIENT_CODES.has(err?.code)) return true;
    const rc = err?.responseCode;
    return typeof rc === 'number' && rc >= 400 && rc < 500;
}

@Injectable()
export class MailService {
    private readonly logger = new Logger(MailService.name);

    constructor(private readonly mailer: MailerService) { }

    async sendVerificationCode(to: string, username: string, code: string) {
        const { html, text } = await renderVerifyEmail({ username, code, expiresInMinutes: 15 });

        await this.sendWithRetry({
            to,
            subject: 'Verify your email',
            html,
            text,
        });
    }

    private async sendWithRetry(options: ISendMailOptions): Promise<void> {
        for (let attempt = 1; ; attempt++) {
            try {
                await this.mailer.sendMail(options);
                return;
            } catch (err) {
                if (attempt >= MAX_ATTEMPTS || !isTransient(err)) throw err;

                const delay = BASE_DELAY_MS * 2 ** (attempt - 1) + Math.random() * 250;
                this.logger.warn(
                    `Mail send failed (attempt ${attempt}/${MAX_ATTEMPTS}), retrying in ${Math.round(delay)}ms: ${err instanceof Error ? err.message : String(err)
                    }`,
                );
                await sleep(delay);
            }
        }
    }
}