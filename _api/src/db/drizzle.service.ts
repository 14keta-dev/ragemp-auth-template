import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { relations } from './relations.js';
import { env } from '../utils/env.js';

@Injectable()
export class DrizzleService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(DrizzleService.name);

    private readonly pool = new Pool({
        connectionString: env.DATABASE_URL,
        max: env.DB_POOL_MAX,
        connectionTimeoutMillis: 5_000,
        idleTimeoutMillis: 30_000,
        statement_timeout: env.DB_STATEMENT_TIMEOUT_MS,
        application_name: env.SERVICE_ID,
    });

    readonly db = drizzle({
        client: this.pool,
        relations,
        logger:
            env.LOG_LEVEL === 'debug'
                ? { logQuery: (query) => this.logger.debug(`SQL: ${query}`) }
                : false,
    });

    constructor() {
        this.pool.on('error', (err) => {
            this.logger.error(`Idle pg client error: ${err.message}`, err.stack);
        });
    }

    async onModuleInit() {
        const client = await this.pool.connect();
        try {
            await client.query('select 1');
            this.logger.log(`Database connected (pool max=${env.DB_POOL_MAX})`);
        } finally {
            client.release();
        }
    }

    async onModuleDestroy() {
        this.logger.log('Draining database pool');
        await this.pool.end();
    }
}