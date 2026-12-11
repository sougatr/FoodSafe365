import { createHash } from 'crypto';
import { NextResponse } from 'next/server';
import { fail } from '../../../../../../lib/response';
import { parseBoundedJson } from '../../../../../../lib/body-guard';
import { checkRateLimit, getClientIp, createRateLimitHeaders } from '../../../../../../lib/rate-limiter';
import { isDatabaseConfigured } from '../../../../../../lib/db';
import { generateCode, maskIdentifier, parseIdentifier, storeLoginOtp, findRestaurantUser } from '../../../../../../lib/login-otp';
import { sendLoginCode } from '../../../../../../lib/otp-delivery';

/**
 * POST /api/v1/auth/otp/request   { identifier: "9876543210" | "you@example.com" }
 *
 * Sends a 6-digit sign-in code. The reply is the same whether or not an account exists,
 * so the form cannot be used to find out who is registered.
 */
export async function POST(req: Request) {
  try {
    const parsed = await parseBoundedJson<any>(req);
    if (!parsed.ok) return fail(parsed.code, parsed.message, parsed.status);

    const id = parseIdentifier(parsed.data?.identifier);
    if (!id) return fail('VALIDATION_ERROR', 'Enter a 10-digit mobile number or an email address.', 400);

    const ip = getClientIp(req);
    const idHash = createHash('sha256').update(id.value).digest('hex').slice(0, 24);
    const limits = [
      await checkRateLimit({ key: `rl:otp:req:ip:${ip}`, limit: 10, windowSeconds: 15 * 60 }),
      await checkRateLimit({ key: `rl:otp:req:id:${idHash}`, limit: 3, windowSeconds: 10 * 60 })
    ];
    const blocked = limits.find(l => !l.allowed);
    if (blocked) {
      return NextResponse.json(
        { data: null, error: { code: 'RATE_LIMITED', message: 'Too many codes requested. Please wait a few minutes and try again.' } },
        { status: 429, headers: createRateLimitHeaders(blocked) }
      );
    }

    const dbMode = isDatabaseConfigured();
    if (!dbMode && process.env.NODE_ENV === 'production') {
      return fail('CONFIGURATION_ERROR', 'Sign-in is not available right now.', 503);
    }

    let accountExists = true;
    if (dbMode) accountExists = Boolean(await findRestaurantUser(id));

    let devCode: string | undefined;
    if (accountExists) {
      const code = generateCode();
      await storeLoginOtp(id, code);
      const sent = await sendLoginCode(id, code);
      if (!sent.delivered) {
        return fail('DELIVERY_FAILED', id.channel === 'sms'
          ? 'We could not send the SMS. Please try email, or try again in a minute.'
          : 'We could not send the email. Please try your mobile number, or try again in a minute.', 502);
      }
      if (process.env.NODE_ENV !== 'production' && sent.simulated) devCode = code; // local testing only
    }

    return NextResponse.json({
      data: { sent: true, channel: id.channel, to: maskIdentifier(id), ...(devCode ? { devCode } : {}) },
      error: null
    });
  } catch (e: any) {
    console.error('[otp/request] error', e?.message || e);
    return fail('INTERNAL_ERROR', 'Could not send the code. Please try again.', 500);
  }
}
