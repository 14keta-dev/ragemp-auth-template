import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
    ApiBadRequestResponse,
    ApiConflictResponse,
    ApiCreatedResponse,
    ApiForbiddenResponse,
    ApiOkResponse,
    ApiOperation,
    ApiSecurity,
    ApiServiceUnavailableResponse,
    ApiTags,
    ApiTooManyRequestsResponse,
    ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { RegisteredAccountType } from '../models/auth/registered-account.type.js';
import { LoginResultType } from '../models/auth/login-result.type.js';
import { AuthService } from '@/service';
import { RegisterAccountInput, VerifyEmailInput, LoginAccountInput, ResumeSessionInput, RevokeSessionInput, ResendCodeInput } from '@/dto';
import { Public, Auth } from '@/common/acess-token.guard.js';
import type { AuthContext } from '@/common/acess-token.guard.js';

@ApiTags('auth')
@ApiSecurity('server-key')
@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Post('register')
    @Public()
    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    @ApiOperation({
        summary: 'Register an account',
        description:
            'Registers a new account and emails a 6-digit verification code (valid 15 minutes). ' +
            'Rate limited to 5 requests per minute per Rockstar ID.',
    })
    @ApiCreatedResponse({ type: RegisteredAccountType })
    @ApiBadRequestResponse({ description: 'Validation failed.' })
    @ApiConflictResponse({ description: 'Email, username or Rockstar ID is already in use.' })
    @ApiServiceUnavailableResponse({ description: 'Verification email could not be sent; nothing was saved.' })
    @ApiTooManyRequestsResponse({ description: 'Rate limit exceeded.' })
    registerAccount(@Body() input: RegisterAccountInput) {
        return this.authService.registerAccount(input);
    }

    @Post('verify-email')
    @Public()
    @HttpCode(HttpStatus.OK)
    @Throttle({ default: { limit: 10, ttl: 60_000 } })
    @ApiOperation({
        summary: 'Verify an email address',
        description:
            'Verifies the email with the 6-digit code. Returns true on success. ' +
            'Rate limited to 10 requests per minute per account.',
    })
    @ApiOkResponse({ type: Boolean })
    @ApiBadRequestResponse({ description: 'Wrong or expired code, or more than 5 attempts.' })
    @ApiTooManyRequestsResponse({ description: 'Rate limit exceeded.' })
    verifyEmail(@Body() input: VerifyEmailInput) {
        return this.authService.verifyEmail(input);
    }

    @Post('login')
    @Public()
    @HttpCode(HttpStatus.OK)
    @Throttle({ default: { limit: 10, ttl: 60_000 } })
    @ApiOperation({
        summary: 'Log in',
        description:
            'Logs in and returns the account with its characters ordered by slot. ' +
            'Rate limited to 10 requests per minute per Rockstar ID.',
    })
    @ApiOkResponse({ type: LoginResultType })
    @ApiUnauthorizedResponse({ description: 'Wrong credentials.' })
    @ApiForbiddenResponse({
        description:
            'Account suspended or email not verified. Suspensions include `duration` (ms, null if permanent) ' +
            'and, for temporary ones, `suspendedUntil`.',
    })
    @ApiTooManyRequestsResponse({ description: 'Rate limit exceeded.' })
    login(@Body() input: LoginAccountInput) {
        return this.authService.login(input);
    }

    @Post('session/resume')
    @Public()
    @HttpCode(HttpStatus.OK)
    @Throttle({ default: { limit: 10, ttl: 60_000 } })
    @ApiOperation({
        summary: 'Resume a session',
        description:
            'Logs in with a stored session token. Returns the same payload as login plus a rotated `sessionToken`; ' +
            'the old token stops working. On 401 the client must discard its token.',
    })
    @ApiOkResponse({ type: LoginResultType })
    @ApiUnauthorizedResponse({ description: 'Token invalid, expired, or used from another device / Rockstar ID.' })
    @ApiForbiddenResponse({ description: 'Account suspended or email not verified.' })
    @ApiTooManyRequestsResponse({ description: 'Rate limit exceeded.' })
    resumeSession(@Body() input: ResumeSessionInput) {
        return this.authService.resumeSession(input);
    }

    @Post('session/revoke')
    @Public()
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Log out this device (deletes the session)' })
    async revokeSession(@Body() input: RevokeSessionInput) {
        await this.authService.revokeSession(input.token);
    }

    @Post('logout')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Revoke the current access token' })
    async logout(@Auth() auth: AuthContext) {
        await this.authService.logout(auth.accessToken);
    }

    @Post('resend-code')
    @Public()
    @HttpCode(HttpStatus.OK)
    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    @ApiOperation({
        summary: 'Resend the verification code',
        description:
            'Sends a fresh 6-digit code to an unverified account and invalidates the old one. ' +
            'At most one email per 60 seconds per account.',
    })
    @ApiOkResponse({ description: 'Returns the email address the code was sent to.' })
    @ApiBadRequestResponse({ description: 'Account does not exist or is already verified.' })
    @ApiServiceUnavailableResponse({ description: 'Verification email could not be sent; the old code still works.' })
    @ApiTooManyRequestsResponse({ description: 'Cooldown active. The body has `retryAfter` in seconds.' })
    resendCode(@Body() input: ResendCodeInput) {
        return this.authService.resendVerificationCode(input.accountId);
    }
}