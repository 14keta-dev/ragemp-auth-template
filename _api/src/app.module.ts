import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { createObserveModule } from '@nestjs/observe';
import { ThrottlerModule } from '@nestjs/throttler';
import { DrizzleModule } from './db/drizzle.module.js';
import { env } from './utils/env.js';
import { PlayerThrottlerGuard } from './common/player-throttler.guard.js';
import { ResponseInterceptor } from './common/response.interceptor.js';
import { AuthModule } from './module/auth.module.js';
import { CharacterModule } from './module/character.module.js';
import { AccessTokenModule, RageServerModule } from './module/index.js';
import { ServerKeyGuard } from './common/server-key.guard.js';
import { AccessTokenGuard } from './common/acess-token.guard.js';
export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    DrizzleModule,
    AccessTokenModule,
    ObserveModule.forRoot({
      appKey: env.OBSERVE_APP_KEY,
      appSecret: env.OBSERVE_APP_SECRET,
      runtimeMetrics: !Boolean(process.versions?.['webcontainer']),
      serviceId: env.SERVICE_ID,
    }),
    AuthModule,
    CharacterModule,
    RageServerModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ServerKeyGuard },
    { provide: APP_GUARD, useClass: AccessTokenGuard },
    { provide: APP_GUARD, useClass: PlayerThrottlerGuard },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})
export class AppModule { }