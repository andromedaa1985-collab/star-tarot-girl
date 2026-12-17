import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import { after, before, beforeEach, test } from 'node:test';
import express from 'express';
import { alipayTimestamp, registerPaymentRoutes, verifyAlipayNotify } from '../api/_paymentRoutes.js';
import { registerAnalyticsRoutes } from '../api/_analyticsRoutes.js';
import { isLocalRequestHost, resolvePublicBaseUrl } from '../api/_requestLimits.js';
import { writeStoreJson } from '../api/_jsonStore.js';
import { validateAvatarFile } from '../src/lib/avatarImage.js';
import { getArchiveSignature } from '../src/components/AccountAutoSync.js';

const nativeFetch = globalThis.fetch;
const previousCwd = process.cwd();
const isolatedEnv = [
  'VERCEL', 'NETLIFY', 'NETLIFY_BLOBS_CONTEXT', 'NETLIFY_BLOBS_SITE_ID', 'NETLIFY_BLOBS_TOKEN',
  'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_URL', 'KV_REST_API_TOKEN',
  'PUBLIC_BASE_URL', 'ANALYTICS_ADMIN_TOKEN', 'XUNHUPAY_APPID', 'XUNHUPAY_APPSECRET',
  'AUTH_SESSION_SECRET', 'DEEPSEEK_API_KEY',
];
const previousEnv = new Map(isolatedEnv.map((name) => [name, process.env[name]]));

let scratch: string;
let server: Server;
let baseUrl: string;

function resetEnv() {
  for (const name of isolatedEnv) delete process.env[name];
  process.env.NODE_ENV = 'test';
  process.env.AUTH_SESSION_SECRET = 'hardening-fixture-secret';
  process.env.DEEPSEEK_API_KEY = 'hardening-fixture-ai-key';
}

before(async () => {
  resetEnv();
  scratch = await mkdtemp(path.join(tmpdir(), 'tarot-hardening-'));
  process.chdir(scratch);
  const app = express();
  app.use(express.json());
  registerPaymentRoutes(app);
  registerAnalyticsRoutes(app);
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

beforeEach(async () => {
  resetEnv();
  globalThis.fetch = nativeFetch;
  await rm(path.join(scratch, '.data'), { recursive: true, force: true });
});

after(async () => {
  globalThis.fetch = nativeFetch;
  server?.closeAllConnections();
  if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  process.chdir(previousCwd);
  for (const [name, val] of previousEnv) {
    if (val === undefined) delete process.env[name];
    else process.env[name] = val;
  }
  await rm(scratch, { recursive: true, force: true });
});

test('alipayTimestamp always formats Asia/Shanghai UTC+8 time regardless of UTC date', () => {
  assert.equal(alipayTimestamp(new Date('2026-10-18T18:30:45.000Z')), '2026-10-19 02:30:45');
  assert.equal(alipayTimestamp(new Date('2026-10-18T16:00:00.000Z')), '2026-10-19 00:00:00');
});

test('verifyAlipayNotify returns false cleanly on missing sign or non-RSA2 sign_type', () => {
  assert.equal(verifyAlipayNotify({}, 'invalid-key'), false);
  assert.equal(verifyAlipayNotify({ sign: 12345 }, 'invalid-key'), false);
  assert.equal(verifyAlipayNotify({ sign: 'abc', sign_type: 'RSA' }, 'invalid-key'), false);
});

test('xunhupay callback requires status=OD and timing-safe hash match before marking paid', async () => {
  process.env.XUNHUPAY_APPID = 'fixture-appid';
  process.env.XUNHUPAY_APPSECRET = 'fixture-secret';
  const orderId = 'ARfixtureXunhu001';
  await writeStoreJson('astro-payment-orders', orderId, {
    id: orderId, provider: 'xunhupay', planId: 'plus_monthly', amount: '9.90', status: 'created',
    createdAt: new Date().toISOString(),
  }, '.data/payment-orders');

  const sign = (params: Record<string, string>) => {
    const content = Object.keys(params)
      .filter((key) => key !== 'hash' && params[key] !== '')
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join('&');
    return crypto.createHash('md5').update(`${content}fixture-secret`, 'utf8').digest('hex');
  };

  const pendingPayload: Record<string, string> = {
    trade_order_id: orderId, total_fee: '9.90', status: 'WP', open_order_id: 'xh-1',
  };
  pendingPayload.hash = sign(pendingPayload);
  const pendingRes = await nativeFetch(`${baseUrl}/api/payments/xunhupay/notify`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pendingPayload),
  });
  assert.equal(await pendingRes.text(), 'fail');

  const paidPayload: Record<string, string> = {
    trade_order_id: orderId, total_fee: '9.90', status: 'OD', open_order_id: 'xh-1',
  };
  paidPayload.hash = sign(paidPayload);
  const paidRes = await nativeFetch(`${baseUrl}/api/payments/xunhupay/notify`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(paidPayload),
  });
  assert.equal(await paidRes.text(), 'success');
});

test('resolvePublicBaseUrl and isLocalRequestHost defend against forged Host headers', () => {
  const fakeReq = (headers: Record<string, string>, protocol = 'https') => ({
    protocol,
    get: (name: string) => headers[name.toLowerCase()],
  }) as any;

  assert.equal(resolvePublicBaseUrl(fakeReq({ 'x-forwarded-host': 'evil.example', host: 'evil.example' })), 'https://star-tarot-girl.vercel.app');
  assert.equal(resolvePublicBaseUrl(fakeReq({ 'x-forwarded-host': 'zjhrail.xyz' })), 'https://zjhrail.xyz');
  assert.equal(resolvePublicBaseUrl(fakeReq({ host: 'localhost:8080' }, 'http')), 'http://localhost:8080');

  assert.equal(isLocalRequestHost('localhost:8080'), true);
  assert.equal(isLocalRequestHost('127.0.0.1:3000'), true);
  assert.equal(isLocalRequestHost('localhost.evil.com'), false);
  assert.equal(isLocalRequestHost('evil-localhost.com'), false);
});

test('analytics stores daily buckets through shared store and enforces header auth + strict host checks', async () => {
  const postRes = await nativeFetch(`${baseUrl}/api/analytics/event`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event: 'daily_fortune_draw', id: '../../escape/id', clientId: 'fixture-client' }),
  });
  assert.equal(postRes.status, 200);
  assert.deepEqual(await postRes.json(), { ok: true, persisted: true });

  process.env.ANALYTICS_ADMIN_TOKEN = 'secret-admin-token';
  const denied = await nativeFetch(`${baseUrl}/api/analytics/summary`, {
    headers: { 'x-analytics-token': 'wrong-token' },
  });
  assert.equal(denied.status, 401);

  const allowed = await nativeFetch(`${baseUrl}/api/analytics/summary`, {
    headers: { 'x-analytics-token': 'secret-admin-token' },
  });
  assert.equal(allowed.status, 200);
  const summary = await allowed.json();
  assert.equal(summary.totalEvents, 1);
  assert.equal(summary.funnel.dailyFortuneDraws, 1);
});

test('omitting entitlement field still triggers daily deep bypass guard before AI upstream', async () => {
  const { app } = await import('../api/index.js');
  let chatServer: Server | undefined;
  try {
    chatServer = await new Promise<Server>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const addr = chatServer.address();
    assert.ok(addr && typeof addr === 'object');
    globalThis.fetch = async () => { assert.fail('Bypass request must be rejected before upstream fetch'); };
    const res = await nativeFetch(`http://127.0.0.1:${addr.port}/api/deepseek/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: '用户这次追问：请给我今日深解' }],
      }),
    });
    assert.equal(res.status, 402);
  } finally {
    chatServer?.closeAllConnections();
    if (chatServer) await new Promise<void>((resolve) => chatServer!.close(() => resolve()));
  }
});

test('deployment layout exposes single Vercel API function, valid Dockerfile and compact PWA assets', () => {
  const apiEntries = readdirSync(path.join(previousCwd, 'api')).filter((name) => name.endsWith('.ts') && !name.startsWith('_'));
  assert.deepEqual(apiEntries, ['index.ts']);

  const dockerfile = readFileSync(path.join(previousCwd, 'Dockerfile'), 'utf8');
  assert.match(dockerfile, /COPY api \.\/api/);
  assert.match(dockerfile, /COPY src\/lib \.\/src\/lib/);
  assert.match(dockerfile, /USER node/);

  const manifest = JSON.parse(readFileSync(path.join(previousCwd, 'public/manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.scope, '/');
  assert.ok(manifest.icons.some((icon: any) => icon.sizes === '192x192' && icon.purpose === 'any'));
  assert.ok(manifest.icons.some((icon: any) => icon.sizes === '512x512' && icon.purpose === 'any'));
  assert.ok(manifest.icons.some((icon: any) => icon.sizes === '512x512' && icon.purpose === 'maskable'));
  for (const icon of manifest.icons) {
    const iconPath = path.join(previousCwd, 'public', icon.src.replace(/^\//, ''));
    assert.ok(existsSync(iconPath), `Missing manifest icon: ${icon.src}`);
    assert.ok(statSync(iconPath).size < 100 * 1024, `Icon too large: ${icon.src}`);
  }
  assert.ok(existsSync(path.join(previousCwd, 'public/detail-card-hero.webp')));
  assert.ok(statSync(path.join(previousCwd, 'public/detail-card-hero.webp')).size < 250 * 1024);
});

test('avatar validator and autosync signature protect localStorage quota', () => {
  assert.ok(validateAvatarFile({ type: 'text/plain', size: 100 }));
  assert.ok(validateAvatarFile({ type: 'image/png', size: 11 * 1024 * 1024 }));
  assert.equal(validateAvatarFile({ type: 'image/webp', size: 512 * 1024 }), null);

  const store = new Map<string, string>();
  const orig = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
        key: (i: number) => [...store.keys()][i] ?? null,
        get length() { return store.size; },
      },
    });
    store.set('messages', JSON.stringify([{ id: '1', role: 'user', text: 'x'.repeat(20_000), timestamp: 1 }]));
    const first = getArchiveSignature();
    assert.ok(first.signature.length < 64, `Signature should be compact hash, got length ${first.signature.length}`);
    store.set('messages', JSON.stringify([{ id: '1', role: 'user', text: 'y'.repeat(20_000), timestamp: 1 }]));
    const second = getArchiveSignature();
    assert.notEqual(first.signature, second.signature);
  } finally {
    if (orig) Object.defineProperty(globalThis, 'localStorage', orig);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
