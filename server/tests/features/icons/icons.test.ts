import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '@/app.js';

const app = createApp();

const getIcon = (name: string) =>
  request(app)
    .get(`/api/icons/${encodeURIComponent(name)}`)
    .buffer(true)
    .parse((res, done) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => done(null, body));
    });

describe('icons API', () => {
  it('returns an SVG image for the item name', async () => {
    const res = await getIcon('Butter Croissant');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^image\/svg\+xml/);
    expect(res.body).toMatch(/^<svg /);
    expect(res.body).toContain('🥐');
  });

  it('handles names with spaces and punctuation', async () => {
    const res = await getIcon('Hazelnut Americano with Oat Milk & Brown Sugar Syrup');

    expect(res.status).toBe(200);
    expect(res.body).toContain('☕');
  });

  it('falls back to the default icon for unknown items', async () => {
    const res = await getIcon('Mystery Box');

    expect(res.status).toBe(200);
    expect(res.body).toContain('🍽️');
  });

  it('never echoes the name into the SVG', async () => {
    const res = await getIcon('<script>alert(1)</script>');

    expect(res.body).not.toContain('script');
  });

  it('is cacheable', async () => {
    const res = await getIcon('Flat White');

    expect(res.headers['cache-control']).toBe('public, max-age=86400');
  });
});
