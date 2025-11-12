import { randomBytes } from 'node:crypto';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { rateLimit, requestLog, requireKey } from './middleware.js';

const apiKey = process.env.API_KEY ?? randomBytes(16).toString('hex');
if (!process.env.API_KEY) console.log(`API_KEY is not set, using ${apiKey} for this run`);

const app = new Hono();
app.use(requestLog);

app.get('/public', (c) => c.json({ ok: true }));
app.get('/private', requireKey(apiKey), (c) => c.json({ message: 'You sent the right key.' }));
app.get('/limited', rateLimit(3, 10_000), (c) => c.json({ ok: true }));

const port = Number(process.env.PORT) || 3000;
serve({ fetch: app.fetch, port }, () => console.log(`listening on ${port}`));
