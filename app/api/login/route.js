import {
  admin,
  checkLoginRateLimit,
  clearLoginAttempts,
  getClientIp,
  hasAuthConfig,
  login,
  recordFailedLogin,
  valid,
} from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json({
    authenticated: await admin(),
    authConfigured: hasAuthConfig(),
  });
}

export async function POST(request) {
  if (!hasAuthConfig()) {
    return Response.json(
      { error: 'Admin authentication is not configured on the server.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const limit = checkLoginRateLimit(ip);
  if (!limit.allowed) {
    return Response.json(
      { error: `Too many login attempts. Please wait ${limit.retryAfterSec} seconds.` },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
    );
  }

  try {
    const { username, password } = await request.json();
    if (!valid(username, password)) {
      recordFailedLogin(ip);
      return Response.json({ error: 'Invalid username or password' }, { status: 401 });
    }
    clearLoginAttempts(ip);
    const proto = request.headers.get('x-forwarded-proto');
    const isHttps = proto ? proto === 'https' : request.url.startsWith('https://');
    await login(isHttps);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'Invalid login request' }, { status: 400 });
  }
}
