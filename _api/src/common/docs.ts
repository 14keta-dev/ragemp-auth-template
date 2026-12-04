import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';

export function setupDocs(app: INestApplication) {
    const config = new DocumentBuilder()
        .setTitle('API')
        .setDescription(
            'All routes require the `x-server-key` header. ' +
            'Successful responses are wrapped as `{ data, requestId }`; the schemas below describe `data`.',
        )
        .setVersion('1.0')
        .addApiKey({ type: 'apiKey', in: 'header', name: 'x-server-key' }, 'server-key')
        .addTag('auth', 'Registration, email verification and login')
        .build();

    const document = SwaggerModule.createDocument(app, config);

    app.getHttpAdapter().get('/docs-json', (_req: unknown, res: any) => res.send(document));

    app.use(
        '/docs',
        apiReference({
            content: document,
            theme: 'elysiajs',
            layout: 'modern',
            darkMode: true,
            metaData: { title: 'API Docs' },

            hideClientButton: true,

            orderSchemaPropertiesBy: 'alpha',
            persistAuth: false,
            telemetry: false,
            hideSearch: true,
            defaultHttpClient: { targetKey: 'js', clientKey: 'fetch' },
            authentication: { preferredSecurityScheme: 'server-key' },
        }),
    );
}