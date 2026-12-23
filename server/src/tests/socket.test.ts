import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { io as createClient, Socket } from 'socket.io-client';
import { prisma } from '../config/prisma';
import { resetDatabase, startTestServer, stopTestServer, TestServerContext } from './helpers';

function waitForEvent<T>(socket: Socket, event: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for socket event "${event}"`));
    }, 5000);
    socket.once(event, (payload: T) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

describe('Real-Time WebSocket Synchronization', () => {
  let ctx: TestServerContext;
  let token = '';

  beforeAll(async () => {
    await prisma.$connect();
    ctx = await startTestServer();
  });

  beforeEach(async () => {
    await resetDatabase();
    const res = await request(ctx.app).post('/api/auth/register').send({
      name: 'Socket Operator',
      email: 'socket@eyerov.io',
      password: 'SocketPassword!1',
    });
    token = res.body.data.token;
  });

  afterAll(async () => {
    await stopTestServer(ctx);
    await prisma.$disconnect();
  });

  it('rejects unauthenticated WebSocket connections', async () => {
    const client = createClient(ctx.url, {
      transports: ['websocket'],
      reconnection: false,
    });

    const err = await new Promise<Error>((resolve) => {
      client.on('connect_error', resolve);
    });

    expect(err.message).toMatch(/authentication/i);
    client.disconnect();
  });

  it('broadcasts create, status-change, update, and delete events to multiple clients', async () => {
    const clientA = createClient(ctx.url, {
      auth: { token },
      transports: ['websocket'],
      reconnection: false,
    });
    const clientB = createClient(ctx.url, {
      auth: { token },
      transports: ['websocket'],
      reconnection: false,
    });

    await Promise.all([
      new Promise<void>((resolve) => clientA.on('connect', () => resolve())),
      new Promise<void>((resolve) => clientB.on('connect', () => resolve())),
    ]);

    try {
      // 1. CREATE broadcast
      const createdA = waitForEvent<{ id: string; code: string }>(clientA, 'equipment:created');
      const createdB = waitForEvent<{ id: string; code: string }>(clientB, 'equipment:created');
      const activityB = waitForEvent<{ action: string }>(clientB, 'activity:created');

      const createRes = await request(ctx.app)
        .post('/api/equipment')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Realtime ROV',
          code: 'ROV-RT1',
          type: 'Underwater ROV',
          status: 'STANDBY',
          location: 'Dock 1',
        });

      expect(createRes.status).toBe(201);
      const [evA, evB, actB] = await Promise.all([createdA, createdB, activityB]);
      expect(evA.code).toBe('ROV-RT1');
      expect(evB.code).toBe('ROV-RT1');
      expect(actB.action).toBe('CREATED');

      // 2. STATUS CHANGE broadcast
      const statusA = waitForEvent<{ equipment: { status: string }; previousStatus: string; newStatus: string }>(
        clientA,
        'equipment:status-changed'
      );
      const statusB = waitForEvent<{ equipment: { status: string }; previousStatus: string; newStatus: string }>(
        clientB,
        'equipment:status-changed'
      );

      await request(ctx.app)
        .patch(`/api/equipment/${evA.id}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'OPERATIONAL', note: 'Deployed live' });

      const [stA, stB] = await Promise.all([statusA, statusB]);
      expect(stA.previousStatus).toBe('STANDBY');
      expect(stA.newStatus).toBe('OPERATIONAL');
      expect(stB.equipment.status).toBe('OPERATIONAL');

      // 3. UPDATE broadcast
      const updatedB = waitForEvent<{ location: string }>(clientB, 'equipment:updated');
      await request(ctx.app)
        .patch(`/api/equipment/${evA.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ location: 'Dock 3' });
      expect((await updatedB).location).toBe('Dock 3');

      // 4. DELETE broadcast
      const deletedA = waitForEvent<{ id: string }>(clientA, 'equipment:deleted');
      const deletedB = waitForEvent<{ id: string }>(clientB, 'equipment:deleted');
      await request(ctx.app)
        .delete(`/api/equipment/${evA.id}`)
        .set('Authorization', `Bearer ${token}`);

      const [delA, delB] = await Promise.all([deletedA, deletedB]);
      expect(delA.id).toBe(evA.id);
      expect(delB.id).toBe(evA.id);
    } finally {
      clientA.disconnect();
      clientB.disconnect();
    }
  });
});
