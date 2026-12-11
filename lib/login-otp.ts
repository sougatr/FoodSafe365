/**
 * FoodSafe365 — Login OTP (mobile or email)
 *
 * - 6-digit one-time code, valid for 10 minutes, single use, 5 wrong tries.
 * - Only an HMAC hash of the code is stored (never the code).
 * - Stored in PostgreSQL so it works across serverless instances.
 *   With no database (local development only) an in-memory map is used.
 */
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { getSessionSecret } from './session';
import { isDatabaseConfigured, query } from './db';

export type OtpChannel = 'sms' | 'email';
export interface ParsedIdentifier {
  channel: OtpChannel;
  /** Normalised: lower-case email, or 10-digit Indian mobile. */
  value: string;
}

export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Accepts "9876543210", "+91 98765 43210", or an email. Returns null if neither. */
export function parseIdentifier(raw: unknown): ParsedIdentifier | null {
  const text = String(raw ?? '').trim();
  if (!text) return null;
  if (text.includes('@')) {
    const email = text.toLowerCase();
    return EMAIL_RE.test(email) && email.length <= 254 ? { channel: 'email', value: email } : null;
  }
  const digits = text.replace(/\D/g, '');
  const mobile = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
  return /^[6-9]\d{9}$/.test(mobile) ? { channel: 'sms', value: mobile } : null;
}

export function maskIdentifier(id: ParsedIdentifier): string {
  if (id.channel === 'sms') return `+91 ${id.value.slice(0, 2)}••••••${id.value.slice(-2)}`;
  const [name, domain] = id.value.split('@');
  return `${name.slice(0, 2)}•••@${domain}`;
}

export function generateCode(): string {
  return String(randomInt(100000, 1000000));
}

export function hashCode(identifier: string, code: string): string {
  return createHmac('sha256', getSessionSecret()).update(`otp:${identifier}:${code}`).digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, 'hex');
  const bb = Buffer.from(b, 'hex');
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

// ---------- In-memory fallback (no database: local development only) ----------
interface MemOtp { hash: string; attempts: number; expiresAt: number }
declare global { var __foodsafe_login_otps: Map<string, MemOtp> | undefined }
function mem(): Map<string, MemOtp> {
  if (!globalThis.__foodsafe_login_otps) globalThis.__foodsafe_login_otps = new Map();
  return globalThis.__foodsafe_login_otps;
}

/** Stores a fresh code (replacing any earlier unused code for this identifier). */
export async function storeLoginOtp(id: ParsedIdentifier, code: string): Promise<void> {
  const hash = hashCode(id.value, code);
  if (!isDatabaseConfigured()) {
    mem().set(id.value, { hash, attempts: 0, expiresAt: Date.now() + OTP_TTL_MINUTES * 60_000 });
    return;
  }
  await query(`UPDATE login_otps SET consumed_at = now() WHERE identifier = $1 AND consumed_at IS NULL`, [id.value]);
  await query(
    `INSERT INTO login_otps (identifier, channel, code_hash, expires_at)
     VALUES ($1, $2, $3, now() + ($4 || ' minutes')::interval)`,
    [id.value, id.channel, hash, String(OTP_TTL_MINUTES)]
  );
}

export type OtpCheck = { ok: true } | { ok: false; reason: 'invalid' | 'expired' | 'locked' };

/** Checks a code. On success the code is used up. */
export async function checkLoginOtp(id: ParsedIdentifier, code: string): Promise<OtpCheck> {
  const cleaned = String(code ?? '').replace(/\D/g, '');
  if (cleaned.length !== 6) return { ok: false, reason: 'invalid' };
  const hash = hashCode(id.value, cleaned);

  if (!isDatabaseConfigured()) {
    const entry = mem().get(id.value);
    if (!entry || entry.expiresAt < Date.now()) return { ok: false, reason: 'expired' };
    if (entry.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, reason: 'locked' };
    if (safeEqualHex(entry.hash, hash)) { mem().delete(id.value); return { ok: true }; }
    entry.attempts += 1;
    return { ok: false, reason: 'invalid' };
  }

  const rows = await query<{ id: string; code_hash: string; attempts: number; expired: boolean }>(
    `SELECT id, code_hash, attempts, (expires_at < now()) AS expired
       FROM login_otps
      WHERE identifier = $1 AND consumed_at IS NULL
      ORDER BY created_at DESC LIMIT 1`,
    [id.value]
  );
  const row = rows[0];
  if (!row || row.expired) return { ok: false, reason: 'expired' };
  if (row.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, reason: 'locked' };

  if (!safeEqualHex(row.code_hash, hash)) {
    await query(`UPDATE login_otps SET attempts = attempts + 1 WHERE id = $1`, [row.id]);
    return { ok: false, reason: 'invalid' };
  }
  // Single use: only one concurrent request can consume it.
  const used = await query(`UPDATE login_otps SET consumed_at = now() WHERE id = $1 AND consumed_at IS NULL RETURNING id`, [row.id]);
  return used.length ? { ok: true } : { ok: false, reason: 'expired' };
}

export interface RestaurantUser {
  user_id: string;
  email: string | null;
  organisation_id: string;
  outlet_id: string;
  role: string;
}

/** Finds the active restaurant user for a mobile or email (same rules as password login). */
export async function findRestaurantUser(id: ParsedIdentifier): Promise<RestaurantUser | null> {
  const match = id.channel === 'email'
    ? `lower(u.email) = $1`
    : `right(regexp_replace(coalesce(u.mobile, ''), '\\D', '', 'g'), 10) = $1`;
  const rows = await query<RestaurantUser>(
    `SELECT u.id AS user_id, u.email, m.organisation_id, o.id AS outlet_id, r.code AS role
       FROM users u
       JOIN memberships m ON m.user_id = u.id AND m.status = 'active'
       JOIN organisations org ON org.id = m.organisation_id AND org.status = 'active'
       JOIN outlets o ON o.organisation_id = m.organisation_id
                     AND o.status IN ('active', 'onboarding')
                     AND (m.outlet_id IS NULL OR o.id = m.outlet_id)
       JOIN roles r ON r.id = m.role_id
      WHERE ${match} AND u.status = 'active'
      ORDER BY o.created_at ASC
      LIMIT 1`,
    [id.value]
  );
  return rows[0] || null;
}
