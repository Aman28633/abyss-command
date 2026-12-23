import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { prisma } from '../config/prisma';
import { resetDatabase } from './helpers';

const app = createApp();

describe('Authentication API', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('registers a new user and returns a JWT token without exposing passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test Operator',
      email: 'testop@eyerov.io',
      password: 'SecurePassword!1',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('testop@eyerov.io');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First User',
      email: 'dup@eyerov.io',
      password: 'SecurePassword!1',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'dup@eyerov.io',
      password: 'SecurePassword!2',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('EMAIL_EXISTS');
  });

  it('logs in with valid credentials and fetches /api/auth/me', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Meera Nair',
      email: 'meera@eyerov.io',
      password: 'ValidPassword!99',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'meera@eyerov.io',
      password: 'ValidPassword!99',
    });

    expect(loginRes.status).toBe(200);
    const token = loginRes.body.data.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('meera@eyerov.io');
  });

  it('rejects invalid login credentials with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nobody@eyerov.io',
      password: 'WrongPassword',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('blocks unauthorized access to protected routes', async () => {
    const equipmentRes = await request(app).get('/api/equipment');
    expect(equipmentRes.status).toBe(401);

    const invalidTokenRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalidTokenRes.status).toBe(401);
  });
});
