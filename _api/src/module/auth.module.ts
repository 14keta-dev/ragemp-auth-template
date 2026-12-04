import { Module } from '@nestjs/common';
import { PasswordHasher } from '@/utils/hashing.js';
import { MailModule } from './mail.module';
import { AccessTokenService, AuthService } from '@/service';
import { AuthController } from '@/controller';
import { SessionService } from '@/service/session.service';

@Module({
    imports: [MailModule],
    controllers: [AuthController],
    providers: [
        AuthService,
        SessionService,
        PasswordHasher,
        AccessTokenService,
    ],
})
export class AuthModule { }