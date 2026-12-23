import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { prisma } from '../config/prisma';
import { resetDatabase } from './helpers';

const app = createApp();

describe('Equipment CRUD, Validation, Persistence & Dashboard API', () => {
  let token = '';

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await resetDatabase();
    const authRes = await request(app).post('/api/auth/register').send({
      name: 'Rohan Kulkarni',
      email: 'rohan@eyerov.io',
      password: 'EngineerPassword!1',
    });
    token = authRes.body.data.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates, lists, reads, updates, changes status, and deletes equipment', async () => {
    // CREATE
    const createRes = await request(app)
      .post('/api/equipment')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'EyeROV Tuna Test',
        code: 'rov-t01',
        type: 'Underwater ROV',
        status: 'STANDBY',
        location: 'Kochi Bay A',
        description: 'Test inspection ROV',
        lastMaintenanceDate: '2026-12-01',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.code).toBe('ROV-T01'); // normalized uppercase
    const id = createRes.body.data.id;

    // LIST & SEARCH
    const listRes = await request(app)
      .get('/api/equipment?search=tuna')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);

    // READ BY ID
    const getRes = await request(app)
      .get(`/api/equipment/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.name).toBe('EyeROV Tuna Test');

    // UPDATE
    const updateRes = await request(app)
      .patch(`/api/equipment/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        location: 'Offshore Vessel Deck',
        description: 'Updated location before deployment',
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.location).toBe('Offshore Vessel Deck');

    // STATUS CHANGE
    const statusRes = await request(app)
      .patch(`/api/equipment/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        status: 'OPERATIONAL',
        note: 'Passed pre-dive pressure test',
      });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe('OPERATIONAL');

    // STATUS HISTORY
    const historyRes = await request(app)
      .get(`/api/equipment/${id}/history`)
      .set('Authorization', `Bearer ${token}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data).toHaveLength(2);
    expect(historyRes.body.data[0].newStatus).toBe('OPERATIONAL');
    expect(historyRes.body.data[0].previousStatus).toBe('STANDBY');

    // DASHBOARD SUMMARY
    const summaryRes = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${token}`);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.totalEquipment).toBe(1);
    expect(summaryRes.body.data.operationalCount).toBe(1);
    expect(summaryRes.body.data.readinessIndex).toBe(100);

    // DELETE
    const deleteRes = await request(app)
      .delete(`/api/equipment/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleteRes.status).toBe(200);

    // VERIFY DELETED
    const missingRes = await request(app)
      .get(`/api/equipment/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(missingRes.status).toBe(404);

    // ACTIVITY LOG PERSISTS DELETION RECORD
    const activityRes = await request(app)
      .get('/api/activity')
      .set('Authorization', `Bearer ${token}`);
    expect(activityRes.status).toBe(200);
    expect(activityRes.body.data.items.length).toBeGreaterThanOrEqual(4);
    expect(activityRes.body.data.items[0].action).toBe('DELETED');
  });

  it('rejects invalid equipment payloads and duplicate codes', async () => {
    const invalidRes = await request(app)
      .post('/api/equipment')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'X',
        code: 'bad code!',
        type: '',
        status: 'UNKNOWN_STATUS',
        location: '',
      });

    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.error.code).toBe('VALIDATION_ERROR');

    await request(app)
      .post('/api/equipment')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Primary Sonar',
        code: 'SON-900',
        type: 'Sonar System',
        status: 'OPERATIONAL',
        location: 'Lab A',
      });

    const dupRes = await request(app)
      .post('/api/equipment')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Duplicate Sonar',
        code: 'SON-900',
        type: 'Sonar System',
        status: 'STANDBY',
        location: 'Lab B',
      });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('DUPLICATE_CODE');
  });

  it('returns proper 404 for unknown routes and non-existent equipment', async () => {
    const unknownRoute = await request(app).get('/api/nonexistent');
    expect(unknownRoute.status).toBe(404);

    const unknownItem = await request(app)
      .get('/api/equipment/nonexistent-id-123')
      .set('Authorization', `Bearer ${token}`);
    expect(unknownItem.status).toBe(404);
  });
});
