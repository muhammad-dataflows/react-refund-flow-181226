import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '@/app.js';

describe('app', () => {
  it('returns a JSON 404 for unknown routes', async () => {
    const res = await request(createApp()).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found' });
  });
});
