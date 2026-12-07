import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { timingSafeEqual, createHash } from 'node:crypto';

const COOKIE_NAME = 'sb_session';
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

const loginAttempts = new Map();

export function hasAuthConfig() {
  return Boolean(
    process.env.ADMIN_PASSWORD &&
      process.env.SESSION_SECRET &&
      process.env.SESSION_SECRET.length >= 32
  );
}

function getKey() {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    throw new Error('Configure SESSION_SECRET (at least 32 characters)');
  }
  return new TextEncoder().encode(process.env.SESSION_SECRET);
}

export function getClientIp(request) {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'unknown';
}

export function checkLoginRateLimit(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry) return { allowed: true, retryAfterSec: 0 };
  if (now - entry.firstAt > RATE_WINDOW_MS) {
    loginAttempts.delete(ip);
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    const retryAfterSec = Math.ceil((RATE_WINDOW_MS - (now - entry.firstAt)) / 1000);
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLogin(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now - entry.firstAt > RATE_WINDOW_MS) {
    loginAttempts.set(ip, { count: 1, firstAt: now });
  } else {
    entry.count += 1;
  }
}

export function clearLoginAttempts(ip) {
  loginAttempts.delete(ip);
}

export function valid(username, password) {
  if (!process.env.ADMIN_PASSWORD) return false;
  const hash = (x) => createHash('sha256').update(String(x ?? '')).digest();
  const expectedUser = process.env.ADMIN_USERNAME || 'admin';
  return (
    timingSafeEqual(hash(username), hash(expectedUser)) &&
    timingSafeEqual(hash(password), hash(process.env.ADMIN_PASSWORD))
  );
}

export async function login(isHttps = process.env.VERCEL === '1') {
  const token = await new SignJWT({ role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(getKey());

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: Boolean(isHttps),
    sameSite: 'strict',
    path: '/',
    maxAge: 28800,
  });
}

export async function logout() {
  (await cookies()).delete(COOKIE_NAME);
}

export function verifySameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!host) return true;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host;
  } catch {
    return false;
  }
}

export async function admin() {
  try {
    if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
      return false;
    }
    const token = (await cookies()).get(COOKIE_NAME)?.value || '';
    if (!token) return false;
    const { payload } = await jwtVerify(token, getKey());
    return payload.role === 'admin';
  } catch {
    return false;
  }
}
