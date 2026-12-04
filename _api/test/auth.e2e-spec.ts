import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import { randomInt } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '@/app.module';
import { AllExceptionsFilter } from '@/common/all-exceptions.filter';
import { requestLogger } from '@/common/request-logger.middleware';
import { createValidationPipe } from '@/common/validation';
import { DrizzleService } from '@/db/drizzle.service';
import { accounts } from '@/db/schema';
import { MailService } from '@/service/mail.service';

describe('Auth flow (e2e)', () => {
    let app: NestExpressApplication;
    const mail = { sendVerificationCode: vi.fn().mockResolvedValue(undefined) };

    const id = randomInt(100_000_000, 999_999_999).toString();
    const user = {
        username: `e2e_${id}`,
        email: `e2e_${id}@gmail.com`,
        password: 'e2e-password-123',
        rockstarId: id,
        ip: '203.0.113.7',
    };
    const credentials = {
        username: user.username,
        password: user.password,
        rockstarId: user.rockstarId,
        ip: user.ip,
    };
    const device = { rockstarId: user.rockstarId, serial: 'e2e-serial', ip: user.ip };

    let accountId: string;
    let accessToken: string;
    let sessionToken: string;

    const post = (path: string, body?: object) =>
        request(app.getHttpServer())
            .post(path)
            .set('x-server-key', process.env.SERVER_KEY!)
            .send(body);

    const sentCode = (): string => mail.sendVerificationCode.mock.calls[0][2];

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
            .overrideProvider(MailService)
            .useValue(mail)
            .compile();

        app = moduleRef.createNestApplication<NestExpressApplication>();
        // Mirror the parts of main.ts that change request handling.
        app.useGlobalPipes(createValidationPipe());
        app.useGlobalFilters(new AllExceptionsFilter());
        app.use(requestLogger);
        await app.init();
    });

    afterAll(async () => {
        if (!app) return;
        // Removes only this run's account; related rows cascade.
        await app.get(DrizzleService).db.delete(accounts).where(eq(accounts.username, user.username));
        await app.close();
    });

    it('rejects a request without the server key', async () => {
        await request(app.getHttpServer()).post('/auth/login').send(credentials).expect(401);
    });

    it('rejects unknown fields', async () => {
        const res = await post('/auth/register', { ...user, admin: true }).expect(400);

        expect(res.body.errors).toContainEqual({ field: 'admin', message: 'Unknown field' });
    });

    it('registers an account', async () => {
        const res = await post('/auth/register', user).expect(201);

        expect(res.body.data).toMatchObject({ username: user.username, email: user.email });
        expect(res.body.requestId).toBeDefined();
        expect(sentCode()).toMatch(/^\d{6}$/);
        accountId = res.body.data.id;
    });

    it('blocks login before the email is verified', async () => {
        await post('/auth/login', credentials).expect(403);
    });

    it('rejects a wrong code, then accepts the right one', async () => {
        const wrong = sentCode() === '000000' ? '000001' : '000000';
        await post('/auth/verify-email', { accountId, code: wrong }).expect(400);

        const res = await post('/auth/verify-email', { accountId, code: sentCode() }).expect(200);
        expect(res.body.data).toBe(true);
    });

    it('refuses to register the same details again', async () => {
        await post('/auth/register', user).expect(409);
    });

    it('logs in and issues both tokens', async () => {
        const res = await post('/auth/login', {
            ...credentials,
            rememberMe: true,
            serial: device.serial,
        }).expect(200);

        expect(res.body.data.account).toEqual({ id: accountId, username: user.username });
        expect(res.body.data.characters).toEqual([]);
        expect(res.body.data.accessToken).toMatch(/^[a-f0-9]{64}$/);
        expect(res.body.data.sessionToken).toMatch(/^[a-f0-9]{64}$/);
        sessionToken = res.body.data.sessionToken;
    });

    it('rotates the session token on resume', async () => {
        const res = await post('/auth/session/resume', { ...device, token: sessionToken }).expect(200);

        expect(res.body.data.sessionToken).not.toBe(sessionToken);
        await post('/auth/session/resume', { ...device, token: sessionToken }).expect(401);

        sessionToken = res.body.data.sessionToken;
        accessToken = res.body.data.accessToken;
    });

    it('revokes the access token on logout', async () => {
        const logout = () => post('/auth/logout').set('authorization', `Bearer ${accessToken}`);

        await logout().expect(204);
        await logout().expect(401);
    });

    it('ends the session on revoke', async () => {
        await post('/auth/session/revoke', { token: sessionToken }).expect(204);
        await post('/auth/session/resume', { ...device, token: sessionToken }).expect(401);
    });
});
