import { MailerModule } from '@nestjs-modules/mailer';
import { Module } from '@nestjs/common';
import { env } from '../utils/env.js';
import { MailService } from '@/service/mail.service';

@Module({
    imports: [
        MailerModule.forRoot({
            transport: {
                host: env.MAIL_HOST,
                port: env.MAIL_PORT,
                secure: false,
                ignoreTLS: true,
                connectionTimeout: 5_000,
                greetingTimeout: 5_000,
                socketTimeout: 10_000,
            },
            defaults: { from: env.MAIL_FROM },
        }),
    ],
    providers: [MailService],
    exports: [MailService],
})
export class MailModule { }