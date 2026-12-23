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

describe('ABYSS Navigator AI Copilot & Human-in-the-Loop Execution', () => {
  let ctx: TestServerContext;
  let token = '';
  let otherToken = '';

  beforeAll(async () => {
    await prisma.$connect();
    ctx = await startTestServer();
  });

  beforeEach(async () => {
    await resetDatabase();
    const userRes = await request(ctx.app).post('/api/auth/register').send({
      name: 'Navigator Operator',
      email: 'nav@eyerov.io',
      password: 'NavPassword!1',
    });
    token = userRes.body.data.token;

    const otherRes = await request(ctx.app).post('/api/auth/register').send({
      name: 'Other Operator',
      email: 'other@eyerov.io',
      password: 'OtherPassword!1',
    });
    otherToken = otherRes.body.data.token;

    await request(ctx.app)
      .post('/api/equipment')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'EyeROV Tuna MK-IV',
        code: 'ROV-001',
        type: 'Underwater ROV',
        status: 'OPERATIONAL',
        location: 'Kochi Bay A',
      });

    await request(ctx.app)
      .post('/api/equipment')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Side-Scan Sonar',
        code: 'SON-202',
        type: 'Sonar System',
        status: 'OFFLINE',
        location: 'Vault C4',
      });
  });

  afterAll(async () => {
    await stopTestServer(ctx);
    await prisma.$disconnect();
  });

  it('blocks unauthorized users from accessing AI endpoints and tools', async () => {
    expect((await request(ctx.app).get('/api/ai/status')).status).toBe(401);
    expect((await request(ctx.app).post('/api/ai/chat').send({ message: 'status' })).status).toBe(401);
    expect((await request(ctx.app).post('/api/ai/tools/getFleetReadiness').send({})).status).toBe(401);
  });

  it('returns grounded AI readiness facts without exposing API keys', async () => {
    const statusRes = await request(ctx.app)
      .get('/api/ai/status')
      .set('Authorization', `Bearer ${token}`);
    expect(statusRes.status).toBe(200);
    expect(JSON.stringify(statusRes.body)).not.toMatch(/GEMINI_API_KEY.*=/);

    const chatRes = await request(ctx.app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'What is our current fleet readiness?' });

    expect(chatRes.status).toBe(200);
    expect(chatRes.body.data.toolsUsed).toContain('getFleetReadiness');
    expect(chatRes.body.data.reply).toContain('50%');
    expect(chatRes.body.data.reply).toContain('SON-202');
  });

  it('rejects invalid AI tool parameters using Zod validation', async () => {
    const badCode = await request(ctx.app)
      .post('/api/ai/tools/proposeCreateEquipment')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Bad ROV',
        code: 'invalid code!',
        type: 'Underwater ROV',
        location: 'Lab',
      });

    expect(badCode.status).toBe(400);
    expect(badCode.body.error.code).toBe('INVALID_TOOL_PARAMS');

    const badTool = await request(ctx.app)
      .post('/api/ai/tools/dropAllTables')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(badTool.status).toBe(400);
  });

  it('requires explicit confirmation before mutating DB and syncs confirmed changes across sockets', async () => {
    const clientA = createClient(ctx.url, { auth: { token }, transports: ['websocket'], reconnection: false });
    const clientB = createClient(ctx.url, { auth: { token }, transports: ['websocket'], reconnection: false });

    await Promise.all([
      new Promise<void>((resolve) => clientA.on('connect', () => resolve())),
      new Promise<void>((resolve) => clientB.on('connect', () => resolve())),
    ]);

    try {
      // 1. Propose update via AI chat — MUST NOT mutate DB yet
      const proposalRes = await request(ctx.app)
        .post('/api/ai/chat')
        .set('Authorization', `Bearer ${token}`)
        .send({ message: 'Set SON-202 to operational' });

      expect(proposalRes.status).toBe(200);
      expect(proposalRes.body.data.pendingActions).toHaveLength(1);
      const actionId = proposalRes.body.data.pendingActions[0].actionId;

      const beforeConfirm = await request(ctx.app)
        .get('/api/equipment?search=SON-202')
        .set('Authorization', `Bearer ${token}`);
      expect(beforeConfirm.body.data[0].status).toBe('OFFLINE');

      // 2. Another user cannot confirm someone else's pending action
      const forbiddenRes = await request(ctx.app)
        .post(`/api/ai/actions/${actionId}/confirm`)
        .set('Authorization', `Bearer ${otherToken}`);
      expect(forbiddenRes.status).toBe(403);

      // 3. Original operator confirms — persists to PostgreSQL & broadcasts Socket.IO events
      const evA = waitForEvent<{ equipment: { code: string; status: string } }>(
        clientA,
        'equipment:status-changed'
      );
      const evB = waitForEvent<{ equipment: { code: string; status: string } }>(
        clientB,
        'equipment:status-changed'
      );

      const confirmRes = await request(ctx.app)
        .post(`/api/ai/actions/${actionId}/confirm`)
        .set('Authorization', `Bearer ${token}`);
      expect(confirmRes.status).toBe(200);

      const [aData, bData] = await Promise.all([evA, evB]);
      expect(aData.equipment.code).toBe('SON-202');
      expect(aData.equipment.status).toBe('OPERATIONAL');
      expect(bData.equipment.status).toBe('OPERATIONAL');

      const afterConfirm = await request(ctx.app)
        .get('/api/equipment?search=SON-202')
        .set('Authorization', `Bearer ${token}`);
      expect(afterConfirm.body.data[0].status).toBe('OPERATIONAL');

      // 4. Cannot re-confirm the same action
      const dupConfirm = await request(ctx.app)
        .post(`/api/ai/actions/${actionId}/confirm`)
        .set('Authorization', `Bearer ${token}`);
      expect(dupConfirm.status).toBe(409);
    } finally {
      clientA.disconnect();
      clientB.disconnect();
    }
  });

  it('cancels proposed delete actions without mutating equipment records', async () => {
    const proposalRes = await request(ctx.app)
      .post('/api/ai/tools/proposeDeleteEquipment')
      .set('Authorization', `Bearer ${token}`)
      .send({ identifier: 'SON-202', reason: 'Decommission test' });

    expect(proposalRes.status).toBe(200);
    const actionId = proposalRes.body.data.pendingAction.actionId;

    const cancelRes = await request(ctx.app)
      .post(`/api/ai/actions/${actionId}/cancel`)
      .set('Authorization', `Bearer ${token}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.action.status).toBe('CANCELLED');

    const checkRes = await request(ctx.app)
      .get('/api/equipment?search=SON-202')
      .set('Authorization', `Bearer ${token}`);
    expect(checkRes.body.data).toHaveLength(1);
  });

  it('evaluates mission readiness accurately with blocker detection', async () => {
    const res = await request(ctx.app)
      .post('/api/ai/tools/evaluateMissionReadiness')
      .set('Authorization', `Bearer ${token}`)
      .send({
        missionName: 'Pipeline Check',
        equipmentCodes: ['ROV-001', 'SON-202'],
      });

    expect(res.status).toBe(200);
    expect(res.body.data.data.verdict).toBe('NO-GO');
    expect(res.body.data.data.blockers).toHaveLength(1);
    expect(res.body.data.data.blockers[0].code).toBe('SON-202');
  });
});
