import http from 'http';
import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { closeSocketServer, initSocketServer } from './sockets/socketServer';

const app = createApp();
const server = http.createServer(app);

initSocketServer(server);

const HOST = '0.0.0.0';

server.listen(env.PORT, HOST, () => {
  console.log(`ABYSS Command API listening on http://${HOST}:${env.PORT}`);
  console.log(`Swagger docs available at http://localhost:${env.PORT}/api/docs`);
});

async function shutdown(signal: string) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  await closeSocketServer();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
