-- Migration 016: One-time login codes (OTP) for restaurant sign-in by mobile or email.
-- Codes are stored only as an HMAC hash, expire quickly and are single-use.

CREATE TABLE IF NOT EXISTS login_otps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier text NOT NULL,
  channel text NOT NULL,
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_login_otps_identifier ON login_otps (identifier, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_mobile_digits ON users (right(regexp_replace(coalesce(mobile, ''), '\D', '', 'g'), 10));
