import { existsSync } from 'node:fs';
import { ConsoleLogger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestNodeApplication, NodeAdapter } from '@nestjs/platform-node';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import { z } from 'zod';
import { AppModule } from './app.module.js';
import { type Env, envSchema } from './config/env.schema.js';

/** The adapter needs TRUST_PROXY before Nest exists, so the env is read here too. */
function loadEnv(): Env {
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
    process.exit(1);
  }
  return parsed.data;
}

/** Helmet's defaults. Outside production, Scalar needs inline and jsDelivr scripts. */
function securityHeaders(isProduction: boolean) {
  if (isProduction) return undefined;
  return {
    contentSecurityPolicy: {
      directives: {
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
      },
    },
  };
}

/** Scalar at /reference, OpenAPI at /openapi.json and /openapi.yaml. */
function setupApiReference(app: NestNodeApplication) {
  const config = new DocumentBuilder()
    .setTitle('NestJS TypeScript Starter API')
    .setDescription(
      'REST API of the NestJS TypeScript starter. Rate limited per client IP; errors follow the Nest HTTP exception format.',
    )
    .setVersion('1.0')
    .build();

  SwaggerModule.setup(
    'reference',
    app,
    () => SwaggerModule.createDocument(app, config),
    {
      ui: false,
      jsonDocumentUrl: 'openapi.json',
      yamlDocumentUrl: 'openapi.yaml',
    },
  );
  app.use('/reference', apiReference({ url: '/openapi.json' }));
}

async function bootstrap() {
  const env = loadEnv();
  const isProduction = env.NODE_ENV === 'production';

  const app = await NestFactory.create<NestNodeApplication>(
    AppModule,
    new NodeAdapter({ trustProxy: env.TRUST_PROXY }),
    { bufferLogs: true },
  );

  app.useLogger(new ConsoleLogger({ json: isProduction }));
  app.useSecurityHeaders(securityHeaders(isProduction));

  // Same-origin only, unless origins are listed.
  if (env.CORS_ORIGINS.length > 0) {
    app.enableCors({
      origin: env.CORS_ORIGINS,
      credentials: true,
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
    });
  }
  // Rejects cross-site, state-changing browser requests, except from the CORS origins.
  app.enableCsrfProtection({ trustedOrigins: env.CORS_ORIGINS });

  if (!isProduction) {
    setupApiReference(app);
  }

  // On SIGTERM/SIGINT: hands locks back, then closes Postgres, Redis and the workers.
  app.enableShutdownHooks();

  await app.listen(env.PORT);
}

await bootstrap();
