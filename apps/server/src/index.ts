import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import multipart from '@fastify/multipart';
import cookie from '@fastify/cookie';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import fastifyStatic from '@fastify/static';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ConfigSchema, type Config } from './shared.js';
import { AuthManager } from './auth.js';
import { Core } from './core.js';
import { VirtualFileSystem } from './vfs.js';
import { registerApiRoutes } from './api.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadConfig(): Config {
  const configPath =
    process.env.CONFIG_PATH || path.join(__dirname, '..', 'config.json');
  if (fs.existsSync(configPath)) {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    return ConfigSchema.parse(raw);
  }
  return ConfigSchema.parse({});
}

async function main(): Promise<void> {
  const config = loadConfig();

  const dataDir = path.resolve(__dirname, '..', config.dataDir);
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(path.join(dataDir, 'storage', 'uploads', '.trash'), { recursive: true });

  const core = new Core(dataDir);
  const auth = new AuthManager(config.sessionMaxAge);
  const vfs = new VirtualFileSystem(dataDir);

  const admin = core.getUserByUsername('admin');
  if (!admin) {
    const passwordHash = await auth.hashPassword('admin');
    core.createUser('admin', passwordHash, undefined, 'admin');
    console.log('Default admin user created (username: admin, password: admin)');
  }

  const app = Fastify({
    logger: {
      level: config.logLevel,
      transport: {
        target: 'pino-pretty',
        options: { colorize: true },
      },
    },
  });

  await app.register(cors, {
    origin: config.corsOrigins.length > 0 ? config.corsOrigins : true,
    credentials: true,
  });

  await app.register(rateLimit, {
    max: config.rateLimitMax,
    timeWindow: config.rateLimitWindow,
  });

  await app.register(multipart, {
    limits: {
      fileSize: config.uploadMaxSize,
    },
  });

  await app.register(cookie);

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Lite-Server API',
        version: '1.0.0',
        description: 'A modern, lightweight, self-hosted file management platform',
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: '/docs',
  });

  await registerApiRoutes(app, auth, core, vfs, dataDir);

  const webDist = path.join(__dirname, '..', '..', 'web', 'dist');
  if (fs.existsSync(webDist)) {
    await app.register(fastifyStatic, {
      root: webDist,
      prefix: '/',
    });

    app.setNotFoundHandler((_request, reply) => {
      reply.sendFile('index.html');
    });
  }

  try {
    await app.listen({ host: config.host, port: config.port });
    console.log(`Lite-Server running at http://${config.host}:${config.port}`);
    console.log(`API Docs: http://${config.host}:${config.port}/docs`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();
