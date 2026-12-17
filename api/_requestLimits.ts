import crypto from 'node:crypto';
import { isIP } from 'node:net';
import type { Request } from 'express';
import { updateStoreJson } from './_jsonStore.js';

const DEFAULT_PUBLIC_BASE_URL = 'https://star-tarot-girl.vercel.app';
const ALLOWED_PUBLIC_HOSTS = new Set([
  'star-tarot-girl.vercel.app',
  'zjhrail.xyz',
  'www.zjhrail.xyz',
  'localhost',
  '127.0.0.1',
  '::1',
  '[::1]',
]);

function isAllowedPublicHost(rawHost: string) {
  const host = rawHost.trim().toLowerCase();
  if (!host || /[\s/\\@]/.test(host)) return false;
  let hostname = host;
  if (host.startsWith('[')) {
    const end = host.indexOf(']');
    if (end === -1) return false;
    hostname = host.slice(0, end + 1);
  } else {
    const colon = host.indexOf(':');
    if (colon !== -1) hostname = host.slice(0, colon);
  }
  if (ALLOWED_PUBLIC_HOSTS.has(hostname)) return true;
  if (/^star-tarot-girl(?:-[a-z0-9-]+)?\.vercel\.app$/.test(hostname)) return true;
  const extraHosts = (process.env.ALLOWED_PUBLIC_HOSTS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return extraHosts.includes(hostname);
}

export function resolvePublicBaseUrl(req: Request) {
  const configured = process.env.PUBLIC_BASE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  const rawProto = (req.get('x-forwarded-proto')?.split(',')[0] || req.protocol || 'https').trim().toLowerCase();
  const proto = rawProto === 'http' ? 'http' : 'https';
  const rawHost = (req.get('x-forwarded-host')?.split(',')[0] || req.get('host') || '').trim();
  if (rawHost && isAllowedPublicHost(rawHost)) {
    return `${proto}://${rawHost}`;
  }
  return DEFAULT_PUBLIC_BASE_URL;
}

export function isLocalRequestHost(rawHost?: string | null) {
  const host = String(rawHost || '').trim().toLowerCase();
  if (!host || /[\s/\\@]/.test(host)) return false;
  let hostname = host;
  if (host.startsWith('[')) {
    const end = host.indexOf(']');
    if (end === -1) return false;
    hostname = host.slice(1, end);
  } else {
    const colon = host.indexOf(':');
    if (colon !== -1) hostname = host.slice(0, colon);
  }
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}

export function requestNetworkKey(req: Request) {
  // These headers are accepted only inside the provider which overwrites them.
  const platformIP = process.env.VERCEL === '1' || process.env.VERCEL === 'true'
    ? req.get('x-vercel-forwarded-for')
    : process.env.NETLIFY === 'true' ? req.get('x-nf-client-connection-ip') : '';
  const candidate = platformIP?.split(',')[0]?.trim();
  const ip = candidate && isIP(candidate) ? candidate : req.ip || req.socket?.remoteAddress || 'unknown';
  return crypto.createHash('sha256').update(`network:${ip}`).digest('hex');
}

export async function consumeRequestLimit(key: string, maximum: number, windowMs: number) {
  const window = Math.floor(Date.now() / windowMs);
  const ttlSeconds = Math.max(60, Math.ceil((windowMs * 2) / 1000));
  await updateStoreJson<{ window: number; count: number }>('astro-request-limits', key, '.data/request-limits', current => {
    const count = current?.window === window ? current.count : 0;
    if (count >= maximum) throw Object.assign(new Error('请求过于频繁，请稍后再试。'), { status: 429, code: 'RATE_LIMITED' });
    return { window, count: count + 1 };
  }, { ttlSeconds });
}
