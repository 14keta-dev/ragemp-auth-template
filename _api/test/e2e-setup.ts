import { parse } from 'dotenv';
import { existsSync, readFileSync } from 'node:fs';

const read = (file: string) => (existsSync(file) ? parse(readFileSync(file)) : {});

const target = (url?: string) => {
    if (!url || !URL.canParse(url)) return undefined;
    const { hostname, pathname } = new URL(url);
    return `${hostname.replace('-pooler', '')}${pathname}`;
};

const testEnv = read('.env.test');
const devEnv = read('.env');

if (!testEnv.DATABASE_URL || !testEnv.SERVER_KEY) {
    throw new Error('.env.test must define DATABASE_URL and SERVER_KEY');
}

if (target(testEnv.DATABASE_URL) === target(devEnv.DATABASE_URL)) {
    throw new Error('.env.test points to the same database as .env. Use a separate Neon branch.');
}

Object.assign(process.env, testEnv, { NODE_ENV: 'test' });