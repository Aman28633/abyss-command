import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { io as createClient } from 'socket.io-client';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { resetDatabase, startTestServer, stopTestServer, TestServerContext } from './helpers';

describe('Real-Time Sync Resilience & Edge Cases', () => {
  let ctx: TestServerContext;
  let token = '';

  beforeAll(async () => {
    await prisma.$connect();
    ctx = await startTestServer();
  });

  beforeEach(async () => {
    await resetDatabase();
    const res = await request(ctx.app).post('/api/auth/register').send({
      name: 'Resilience Tester',
      email: 'sync@eyerov.io',
      password: 'SyncPassword!1',
    });
    token = res.body.data.token;
  });

  afterAll(async () => {
    await stopTestServer(ctx);
    await prisma.$disconnect();
  });

  it('rejects expired JWT tokens on both REST and WebSocket', async () => {
    const expired = jwt.sign(
      { sub: 'fake-id', email: 'x@eyerov.io', name: 'Expired', role: 'OPERATOR' },
      env.JWT_SECRET,
      { expiresIn: -10 }
    );

    const restRes = await request(ctx.app)
      .get('/api/equipment')
      .set('Authorization', `Bearer ${expired}`);
    expect(restRes.status).toBe(401);

    const client = createClient(ctx.url, {
      auth: { token: expired },
      transports: ['websocket'],
      reconnection: false,
    });
    const wsErr = await new Promise<Error>((resolve) => {
      client.on('connect_error', resolve);
    });
    expect(wsErr.message).toMatch(/invalid or expired/i);
    client.disconnect();
  });

  it('preserves ordered event delivery and DB consistency under rapid consecutive status updates', async () => {
    const createRes = await request(ctx.app)
      .post('/api/equipment')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Rapid Test Thruster',
        code: 'THR-R01',
        type: 'Thruster System',
        status: 'STANDBY',
        location: 'Test Tank',
      });
    const id = createRes.body.data.id;

    const client = createClient(ctx.url, {
      auth: { token },
      transports: ['websocket'],
      reconnection: false,
    });
    await new Promise<void>((resolve) => client.on('connect', () => resolve()));

    const receivedStatuses: string[] = [];
    client.on('equipment:status-changed', (payload: { newStatus: string }) => {
      receivedStatuses.push(payload.newStatus);
    });

    const sequence = ['OPERATIONAL', 'UNDER_MAINTENANCE', 'OFFLINE', 'STANDBY', 'OPERATIONAL'];
    try {
      for (const status of sequence) {
        const res = await request(ctx.app)
          .patch(`/api/equipment/${id}/status`)
          .set('Authorization', `Bearer ${token}`)
          .send({ status, note: `Transition to ${status}` });
        expect(res.status).toBe(200);
      }

      // Allow socket delivery
      await new Promise((resolve) => setTimeout(resolve, 250));
      expect(receivedStatuses).toEqual(sequence);

      const finalRes = await request(ctx.app)
        .get(`/api/equipment/${id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(finalRes.body.data.status).toBe('OPERATIONAL');

      const histRes = await request(ctx.app)
        .get(`/api/equipment/${id}/history`)
        .set('Authorization', `Bearer ${token}`);
      expect(histRes.body.data).toHaveLength(sequence.length + 1);
    } finally {
      client.disconnect();
    }
  });
});
