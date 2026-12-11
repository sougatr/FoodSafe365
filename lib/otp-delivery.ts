/**
 * Sends a login code by SMS (Fast2SMS) or email (Resend).
 * Keys come only from environment variables: FAST2SMS_API_KEY, RESEND_API_KEY, EMAIL_FROM.
 */
import { sendOtpSms } from './sms-service';
import type { ParsedIdentifier } from './login-otp';

export interface DeliveryResult { delivered: boolean; simulated?: boolean; detail?: string }

async function sendEmailCode(to: string, code: string): Promise<DeliveryResult> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    if (process.env.NODE_ENV === 'production') {
      console.error('[OTP email] RESEND_API_KEY is not set. Code email was NOT sent.');
      return { delivered: false, detail: 'Email service is not configured' };
    }
    console.warn('[OTP email] RESEND_API_KEY not set; simulating in development.');
    return { delivered: true, simulated: true };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'FoodSafe365 <onboarding@resend.dev>',
        to: [to],
        subject: `${code} is your FoodSafe365 sign-in code`,
        text: `Your FoodSafe365 sign-in code is ${code}.\nIt works for 10 minutes. If you did not ask for it, ignore this email.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:420px;margin:0 auto;padding:24px"><p style="font-size:16px;color:#0f172a">Your FoodSafe365 sign-in code:</p><p style="font-size:36px;font-weight:800;letter-spacing:6px;color:#059669;margin:8px 0">${code}</p><p style="font-size:13px;color:#64748b">It works for 10 minutes. If you did not ask for it, ignore this email.</p></div>`
      })
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.warn('[OTP email] Resend rejected the message:', res.status, body.slice(0, 200));
      return { delivered: false, detail: `Email provider returned ${res.status}` };
    }
    return { delivered: true };
  } catch (err: any) {
    console.warn('[OTP email] network error:', err?.message || err);
    return { delivered: false, detail: 'Email network error' };
  }
}

export async function sendLoginCode(id: ParsedIdentifier, code: string): Promise<DeliveryResult> {
  if (id.channel === 'email') return sendEmailCode(id.value, code);
  const r = await sendOtpSms({ mobile: id.value, otp: code });
  return { delivered: r.success, simulated: r.simulated, detail: r.success ? undefined : r.message };
}
