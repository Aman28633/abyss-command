import http from 'http';
import { createApp } from '../app';
import { initSocketServer, closeSocketServer } from '../sockets/socketServer';
import { prisma } from '../config/prisma';

export interface TestServerContext {
  app: ReturnType<typeof createApp>;
  server: http.Server;
  url: string;
}

export async function startTestServer(): Promise<TestServerContext> {
  const app = createApp();
  const server = http.createServer(app);
  initSocketServer(server);

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  return {
    app,
    server,
    url: `http://127.0.0.1:${port}`,
  };
}

export async function stopTestServer(ctx: TestServerContext | undefined): Promise<void> {
  if (!ctx) return;
  await closeSocketServer();
  if (!ctx.server.listening) return;
  await new Promise<void>((resolve, reject) => {
    ctx.server.close((err) => (err ? reject(err) : resolve()));
  });
}

export async function resetDatabase(): Promise<void> {
  await prisma.activityLog.deleteMany();
  await prisma.equipmentStatusHistory.deleteMany();
  await prisma.equipment.deleteMany();
  await prisma.user.deleteMany();
}
