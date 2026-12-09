import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../app.js';

describe('Security fixes (Lab 07)', () => {
  describe('F1 – Resource ownership enforcement on /api/tasks', () => {
    it('returns 403 when user B or an anonymous caller tries to update user A task', async () => {
      const created = await request(app)
        .post('/api/tasks')
        .set('X-User-Id', 'user-a')
        .send({ title: 'User A confidential task', priority: 'high' });

      expect(created.status).toBe(201);
      expect(created.body.ownerId).toBe('user-a');

      const forbiddenUserB = await request(app)
        .put(`/api/tasks/${created.body.id}`)
        .set('X-User-Id', 'user-b')
        .send({ title: 'Hijacked by User B' });

      expect(forbiddenUserB.status).toBe(403);
      expect(forbiddenUserB.body).toEqual({ error: 'Forbidden' });

      const forbiddenAnon = await request(app)
        .put(`/api/tasks/${created.body.id}`)
        .send({ status: 'done' });

      expect(forbiddenAnon.status).toBe(403);
      expect(forbiddenAnon.body).toEqual({ error: 'Forbidden' });

      const check = await request(app).get(`/api/tasks/${created.body.id}`);
      expect(check.status).toBe(200);
      expect(check.body.title).toBe('User A confidential task');
      expect(check.body.status).toBe('todo');

      const allowedOwner = await request(app)
        .put(`/api/tasks/${created.body.id}`)
        .set('X-User-Id', 'user-a')
        .send({ status: 'doing' });

      expect(allowedOwner.status).toBe(200);
      expect(allowedOwner.body.status).toBe('doing');
    });

    it('returns 403 when user B tries to delete user A task', async () => {
      const created = await request(app)
        .post('/api/tasks')
        .set('X-User-Id', 'user-a')
        .send({ title: 'User A protected task' });

      expect(created.status).toBe(201);

      const forbiddenDelete = await request(app)
        .delete(`/api/tasks/${created.body.id}`)
        .set('X-User-Id', 'user-b');

      expect(forbiddenDelete.status).toBe(403);
      expect(forbiddenDelete.body).toEqual({ error: 'Forbidden' });

      const stillExists = await request(app).get(`/api/tasks/${created.body.id}`);
      expect(stillExists.status).toBe(200);

      const ownerDelete = await request(app)
        .delete(`/api/tasks/${created.body.id}`)
        .set('X-User-Id', 'user-a');

      expect(ownerDelete.status).toBe(200);
      expect(ownerDelete.body).toEqual({ deleted: true, id: created.body.id });
    });

    it('prevents user B or anonymous Clear Done from wiping user A done tasks', async () => {
      const userADone = await request(app)
        .post('/api/tasks')
        .set('X-User-Id', 'user-a')
        .send({ title: 'User A finished task', status: 'done' });

      const userBDone = await request(app)
        .post('/api/tasks')
        .set('X-User-Id', 'user-b')
        .send({ title: 'User B finished task', status: 'done' });

      const clearAsUserB = await request(app)
        .delete('/api/tasks/done')
        .set('X-User-Id', 'user-b');

      expect(clearAsUserB.status).toBe(200);
      expect(clearAsUserB.body).toEqual({ deletedCount: 1 });

      const checkUserA = await request(app).get(`/api/tasks/${userADone.body.id}`);
      expect(checkUserA.status).toBe(200);

      const checkUserB = await request(app).get(`/api/tasks/${userBDone.body.id}`);
      expect(checkUserB.status).toBe(404);
    });
  });

  describe('F2 – Strict Zod schema validation, query hardening & SQLi verification', () => {
    it('rejects unexpected mass-assignment fields (e.g. ownerId, id) on POST and PUT with 400', async () => {
      const spoofCreate = await request(app)
        .post('/api/tasks')
        .set('X-User-Id', 'user-a')
        .send({ title: 'Spoof owner', ownerId: 'victim-user' });

      expect(spoofCreate.status).toBe(400);
      expect(typeof spoofCreate.body.error).toBe('string');

      const created = await request(app)
        .post('/api/tasks')
        .set('X-User-Id', 'user-a')
        .send({ title: 'Legit task' });
      expect(created.status).toBe(201);

      const spoofUpdate = await request(app)
        .put(`/api/tasks/${created.body.id}`)
        .set('X-User-Id', 'user-a')
        .send({ title: 'Updated', ownerId: 'victim-user' });

      expect(spoofUpdate.status).toBe(400);

      const verify = await request(app).get(`/api/tasks/${created.body.id}`);
      expect(verify.body.ownerId).toBe('user-a');
    });

    it('rejects oversized or array-polluted query parameters on GET /api/tasks with 400', async () => {
      const longQ = await request(app).get(`/api/tasks?q=${'a'.repeat(81)}`);
      expect(longQ.status).toBe(400);
      expect(longQ.body).toEqual({ error: 'Search query must be at most 80 characters' });

      const longAssignee = await request(app).get(`/api/tasks?assignee=${'b'.repeat(41)}`);
      expect(longAssignee.status).toBe(400);
      expect(longAssignee.body).toEqual({
        error: 'Assignee filter must be at most 40 characters',
      });

      const pollutedQ = await request(app).get('/api/tasks?q=one&q=two');
      expect(pollutedQ.status).toBe(400);
    });

    it('does not reflect raw invalid status input and rejects control/BiDi override characters', async () => {
      const payload = '<img src=x onerror=alert(1)>';
      const badStatus = await request(app)
        .post('/api/tasks')
        .send({ title: 'Normal title', status: payload });

      expect(badStatus.status).toBe(400);
      expect(badStatus.body).toEqual({ error: 'Status must be todo, doing, or done' });
      expect(JSON.stringify(badStatus.body)).not.toContain(payload);

      const bidiTitle = await request(app)
        .post('/api/tasks')
        .send({ title: 'Invoice \u202Etxt.exe' });
      expect(bidiTitle.status).toBe(400);
    });

    it('safely treats SQL injection payloads in q and assignee filters as literal strings', async () => {
      await request(app).post('/api/tasks').send({ title: 'Deploy API', assignee: 'Lan' });
      await request(app).post('/api/tasks').send({ title: 'Review PR', assignee: 'Minh' });

      const sqliSearch = await request(app)
        .get('/api/tasks')
        .query({ q: "' OR 1=1 --" });
      expect(sqliSearch.status).toBe(200);
      expect(sqliSearch.body).toEqual([]);

      const sqliAssignee = await request(app)
        .get('/api/tasks')
        .query({ assignee: "' OR '1'='1" });
      expect(sqliAssignee.status).toBe(200);
      expect(sqliAssignee.body).toEqual([]);

      const allTasks = await request(app).get('/api/tasks');
      expect(allTasks.status).toBe(200);
      expect(allTasks.body).toHaveLength(2);
    });
  });

  describe('F3 – HTTP security headers, 16kb JSON body limit & safe error handling', () => {
    it('removes X-Powered-By and sets defensive HTTP security headers on API responses', async () => {
      const res = await request(app).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.headers['x-powered-by']).toBeUndefined();
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBe('DENY');
      expect(res.headers['referrer-policy']).toBe('no-referrer');
      expect(res.headers['content-security-policy']).toBe(
        "default-src 'none'; frame-ancestors 'none'",
      );
    });

    it('returns 400 (not 500) on malformed JSON without leaking stack traces', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('Content-Type', 'application/json')
        .send('{"title": "unterminated');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Invalid JSON payload' });
      expect(JSON.stringify(res.body)).not.toMatch(/SyntaxError|at |prisma/i);
    });

    it('returns 413 when JSON payload exceeds 16kb limit', async () => {
      const oversized = JSON.stringify({ title: 'x'.repeat(20_000) });
      const res = await request(app)
        .post('/api/tasks')
        .set('Content-Type', 'application/json')
        .send(oversized);

      expect(res.status).toBe(413);
      expect(res.body).toEqual({ error: 'Payload too large' });
    });
  });
});
