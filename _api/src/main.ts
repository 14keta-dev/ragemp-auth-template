import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule, ObserveInstrument } from './app.module.js';
import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { requestLogger } from './common/request-logger.middleware.js';
import { env } from './utils/env.js';
import { createLogger } from './common/loggger.js';
import { createValidationPipe } from './common/validation.js';
import { setupDocs } from './common/docs';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
    bufferLogs: true,
  });

  app.useLogger(createLogger());
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.set('trust proxy', env.TRUST_PROXY);
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: env.NODE_ENV === 'production' }));
  app.use(requestLogger);
  app.enableCors({
    origin: env.CORS_ORIGINS.length ? env.CORS_ORIGINS : false,
  });
  app.enableShutdownHooks();

  if (env.NODE_ENV !== 'production') {
    setupDocs(app);
  }

  await app.listen(env.PORT, '0.0.0.0');
  logger.log(`Listening on :${env.PORT} (${env.NODE_ENV}, log level ${env.LOG_LEVEL})`);
}

process.on('unhandledRejection', (reason) => {
  new Logger('Process').error(
    'Unhandled rejection',
    reason instanceof Error ? reason.stack : String(reason),
  );
});
process.on('uncaughtException', (err) => {
  new Logger('Process').fatal(`Uncaught exception: ${err.message}`, err.stack);
  process.exit(1);
});

bootstrap().catch((err) => {
  new Logger('Bootstrap').fatal('Failed to start', err instanceof Error ? err.stack : String(err));
  process.exit(1);
});