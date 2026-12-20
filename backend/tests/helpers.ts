import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();
export const api = () => request(app);
export async function login(email = 'arjun.reddy@example.com', password = 'Demo@1234') {
  const r = await request(app).post('/api/auth/login').send({ email, password });
  if (r.status !== 200) throw new Error(`login failed ${r.status} ${JSON.stringify(r.body)}`);
  return { token: r.body.token as string, user: r.body.user, h: { Authorization: `Bearer ${r.body.token}` } };
}
