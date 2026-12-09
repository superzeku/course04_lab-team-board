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
});
