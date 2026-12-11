import { NextResponse } from 'next/server';
import { fail } from '../../../../../../lib/response';
import { parseBoundedJson } from '../../../../../../lib/body-guard';
import { checkRateLimit, getClientIp, createRateLimitHeaders } from '../../../../../../lib/rate-limiter';
import { isDatabaseConfigured, query } from '../../../../../../lib/db';
import { checkLoginOtp, findRestaurantUser, parseIdentifier } from '../../../../../../lib/login-otp';
import { createSessionToken, SESSION_COOKIE_NAME, getSessionCookieOptions } from '../../../../../../lib/session';

/**
 * POST /api/v1/auth/otp/verify   { identifier, code }
 * On success sets the same signed session cookie as password sign-in.
 */
export async function POST(req: Request) {
  try {
    const parsed = await parseBoundedJson<any>(req);
    if (!parsed.ok) return fail(parsed.code, parsed.message, parsed.status);

    const id = parseIdentifier(parsed.data?.identifier);
    const code = String(parsed.data?.code ?? '');
    if (!id || code.replace(/\D/g, '').length !== 6) {
      return fail('VALIDATION_ERROR', 'Enter the 6-digit code we sent you.', 400);
    }

    const rl = await checkRateLimit({ key: `rl:otp:verify:ip:${getClientIp(req)}`, limit: 20, windowSeconds: 15 * 60 });
    if (!rl.allowed) {
      return NextResponse.json(
        { data: null, error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please wait a few minutes.' } },
        { status: 429, headers: createRateLimitHeaders(rl) }
      );
    }

    const dbMode = isDatabaseConfigured();
    if (!dbMode && process.env.NODE_ENV === 'production') {
      return fail('CONFIGURATION_ERROR', 'Sign-in is not available right now.', 503);
    }

    const check = await checkLoginOtp(id, code);
    if (!check.ok) {
      const message =
        check.reason === 'expired' ? 'That code has expired or was not requested. Please send a new one.'
        : check.reason === 'locked' ? 'Too many wrong codes. Please send a new one.'
        : 'That code is not right. Please check and try again.';
      return fail('UNAUTHENTICATED', message, 401);
    }

    let session;
    if (dbMode) {
      const user = await findRestaurantUser(id);
      if (!user) return fail('UNAUTHENTICATED', 'No active account found for this number or email.', 401);
      query(`UPDATE users SET last_login_at = now() WHERE id = $1`, [user.user_id]).catch(() => undefined);
      session = {
        userId: user.user_id,
        organisationId: user.organisation_id,
        outletId: user.outlet_id,
        role: String(user.role),
        journey: 'restaurant' as const,
        email: user.email || (id.channel === 'email' ? id.value : '')
      };
    } else {
      // Local development without a database: sign in to the demo kitchen.
      session = { userId: 'demo-user', organisationId: 'demo-org', outletId: 'demo-outlet', role: 'owner', journey: 'restaurant' as const, email: id.channel === 'email' ? id.value : '' };
    }

    const token = createSessionToken({
      userId: session.userId,
      organisationId: session.organisationId,
      outletId: session.outletId,
      role: session.role,
      journey: session.journey
    });
    const res = NextResponse.json({
      data: {
        user: { id: session.userId, email: session.email },
        organisation: { id: session.organisationId },
        outlet: { id: session.outletId },
        role: session.role,
        journey: session.journey
      },
      error: null
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    for (const k of ['fs_user_id', 'fs_org_id', 'fs_outlet_id', 'fs_role', 'fs_provider_id']) {
      res.cookies.set(k, '', { httpOnly: true, maxAge: 0, path: '/' });
    }
    return res;
  } catch (e: any) {
    console.error('[otp/verify] error', e?.message || e);
    return fail('INTERNAL_ERROR', 'Could not sign you in. Please try again.', 500);
  }
}
