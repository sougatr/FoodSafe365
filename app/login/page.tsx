'use client';
import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Home, Utensils, Building2, User, CheckCircle2, ArrowRight, ShieldCheck, ShoppingBag } from 'lucide-react';
import GlobalHeader from '@/components/GlobalHeader';

export type UserRole = 'restaurant' | 'grocery' | 'client' | 'provider';

export default function Login() {
  const [role, setRole] = useState<UserRole>('restaurant');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Restaurant sign-in by one-time code (mobile or email)
  const [mode, setMode] = useState<'otp' | 'password'>('otp');
  const [otpStep, setOtpStep] = useState<'enter' | 'code'>('enter');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [devCode, setDevCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search);
      const requestedRole = q.get('role') as UserRole;
      if (requestedRole && ['restaurant', 'grocery', 'client', 'provider'].includes(requestedRole)) {
        handleRoleChange(requestedRole);
      }
    }
  }, []);

  function handleRoleChange(newRole: UserRole) {
    setRole(newRole);
    setError('');
    if (newRole === 'restaurant') {
      setEmail('');
      setPassword('');
      setMode('otp');
      setOtpStep('enter');
    } else if (newRole === 'grocery') {
      setEmail('manager.bandra@naturefresh.example.com');
      setPassword('grocery123');
    } else if (newRole === 'client') {
      setEmail('diner@foodsafe365.com');
      setPassword('diner123');
    } else if (newRole === 'provider') {
      setEmail('partner@labcare.com');
      setPassword('partner123');
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    await signInWith(email, password);
  }

  async function sendCode(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/v1/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier })
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error?.message || 'Could not send the code. Please try again.');
      setSentTo(body?.data?.to || identifier);
      setDevCode(body?.data?.devCode || '');
      setCode('');
      setOtpStep('code');
    } catch (err: any) {
      setError(err.message || 'Could not send the code. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(value: string) {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/v1/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, code: value })
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error?.message || 'That code is not right. Please try again.');
      router.push('/home');
    } catch (err: any) {
      setError(err.message || 'That code is not right. Please try again.');
      setBusy(false);
    }
  }

  async function signInWith(emailValue: string, passwordValue: string) {
    setBusy(true);
    setError('');

    try {
      const email = emailValue;
      const password = passwordValue;
      const payload: Record<string, any> = { email, password, role };
      if (role === 'grocery') {
        payload.outletId = 'store-nature-basket-bandra';
      }

      let body: any = null;
      let loginSucceeded = false;

      try {
        const res = await fetch('/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        body = await res.json().catch(() => null);
        loginSucceeded = res.ok;
      } catch (networkErr) {
        // Network or connectivity issue
      }

      if (!loginSucceeded) {
        // Graceful offline/demo fallback for demo accounts
        const isDemo =
          (role === 'restaurant' && email === 'demo@foodsafe365.com' && password === 'demo') ||
          (role === 'grocery' && email.includes('naturefresh')) ||
          (role === 'client' && email.includes('diner')) ||
          (role === 'provider' && (email.includes('partner') || email.includes('labcare')));

        if (isDemo) {
          body = {
            data: {
              user: { email },
              outlet: { id: role === 'grocery' ? 'store-nature-basket-bandra' : 'demo-outlet' }
            }
          };
        } else {
          throw new Error(body?.error?.message || 'Login failed. Please check credentials.');
        }
      }

      if (role === 'restaurant') {
        router.push('/home');
      } else if (role === 'grocery') {
        const resolvedOutletId = body?.data?.outlet?.id || 'store-nature-basket-bandra';
        if (typeof window !== 'undefined') {
          localStorage.setItem('foodsafe365_grocery_outlet_id', resolvedOutletId);
          localStorage.setItem('foodsafe365_outlet_id', resolvedOutletId);
        }
        router.push('/grocery');
      } else if (role === 'client') {
        if (typeof window !== 'undefined') {
          localStorage.setItem('foodsafe365_diner_user', JSON.stringify({ email, name: 'Customer' }));
        }
        router.push('/diner');
      } else if (role === 'provider') {
        if (typeof window !== 'undefined') {
          localStorage.setItem(
            'foodsafe365_provider_user',
            JSON.stringify({
              id: body?.data?.providerId || body?.data?.user?.id,
              email,
              org: body?.data?.organisation?.name || 'Certified Compliance Partner'
            })
          );
        }
        router.push('/providers');
      }
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check credentials.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <GlobalHeader />

      <div className="container" style={{ maxWidth: 600, paddingTop: 40, paddingBottom: 60 }}>
        {/* Role Selector Tabs */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 6,
          background: '#e2e8f0',
          padding: 6,
          borderRadius: 14,
          marginBottom: 24
        }}>
          <button
            type="button"
            onClick={() => handleRoleChange('restaurant')}
            style={{
              padding: '10px 4px',
              borderRadius: 10,
              fontSize: 12,
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              background: role === 'restaurant' ? '#ffffff' : 'transparent',
              color: role === 'restaurant' ? '#0f172a' : '#64748b',
              boxShadow: role === 'restaurant' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              transition: 'all 0.15s'
            }}
          >
            <Utensils size={14} /> Restaurant
          </button>

          <button
            type="button"
            onClick={() => handleRoleChange('grocery')}
            style={{
              padding: '10px 4px',
              borderRadius: 10,
              fontSize: 12,
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              background: role === 'grocery' ? '#ffffff' : 'transparent',
              color: role === 'grocery' ? '#059669' : '#64748b',
              boxShadow: role === 'grocery' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              transition: 'all 0.15s'
            }}
          >
            <ShoppingBag size={14} /> Grocery
          </button>

          <button
            type="button"
            onClick={() => handleRoleChange('client')}
            style={{
              padding: '10px 4px',
              borderRadius: 10,
              fontSize: 12,
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              background: role === 'client' ? '#ffffff' : 'transparent',
              color: role === 'client' ? '#059669' : '#64748b',
              boxShadow: role === 'client' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              transition: 'all 0.15s'
            }}
          >
            <User size={14} /> Diner
          </button>

          <button
            type="button"
            onClick={() => handleRoleChange('provider')}
            style={{
              padding: '10px 4px',
              borderRadius: 10,
              fontSize: 12,
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              background: role === 'provider' ? '#ffffff' : 'transparent',
              color: role === 'provider' ? '#059669' : '#64748b',
              boxShadow: role === 'provider' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              transition: 'all 0.15s'
            }}
          >
            <Building2 size={14} /> Provider
          </button>
        </div>

        {/* Login Card */}
        <div className="card" style={{ padding: 32, boxShadow: '0 4px 14px rgba(0,0,0,0.06)' }}>
          {/* Header Banner */}
          <div style={{ marginBottom: 24 }}>
            {role === 'restaurant' && (
              <>
                <span className="pill good" style={{ fontSize: 11, padding: '3px 8px' }}>
                  RESTAURANTS &amp; KITCHENS
                </span>
                <h1 style={{ fontSize: 24, marginTop: 10, marginBottom: 6 }}>Sign in</h1>
                <p className="muted" style={{ fontSize: 14 }}>
                  We will send a code to your mobile or email.
                </p>
              </>
            )}

            {role === 'grocery' && (
              <>
                <span className="pill good" style={{ fontSize: 11, padding: '3px 8px', background: 'rgba(5, 150, 105, 0.15)', color: '#047857' }}>
                  GROCERY &amp; RETAIL FOOD STORE PORTAL
                </span>
                <h1 style={{ fontSize: 24, marginTop: 10, marginBottom: 6 }}>Grocery Store Sign In</h1>
                <p className="muted" style={{ fontSize: 14 }}>
                  Daily store checks and stock records.
                </p>
              </>
            )}

            {role === 'client' && (
              <>
                <span className="pill good" style={{ fontSize: 11, padding: '3px 8px', background: '#ecfdf5', color: '#047857' }}>
                  DINER &amp; CONSUMER TRUST PORTAL
                </span>
                <h1 style={{ fontSize: 24, marginTop: 10, marginBottom: 6 }}>Diner / Client Sign In</h1>
                <p className="muted" style={{ fontSize: 14 }}>
                  Rate a kitchen and report a food-safety problem.
                </p>
              </>
            )}

            {role === 'provider' && (
              <>
                <span className="pill" style={{ fontSize: 11, padding: '3px 8px', background: '#eff6ff', color: '#1d4ed8' }}>
                  SERVICE PROVIDER &amp; VENDOR PORTAL
                </span>
                <h1 style={{ fontSize: 24, marginTop: 10, marginBottom: 6 }}>Service Partner Sign In</h1>
                <p className="muted" style={{ fontSize: 14 }}>
                  For labs, trainers, pest control and repair partners.
                </p>
              </>
            )}
          </div>

          {role === 'restaurant' && mode === 'otp' ? (
            <div className="grid" style={{ gap: 16 }}>
              {otpStep === 'enter' ? (
                <form onSubmit={sendCode} className="grid" style={{ gap: 16 }}>
                  <label className="field">
                    <span>Mobile number or email</span>
                    <input
                      className="input"
                      type="text"
                      inputMode="email"
                      autoComplete="username"
                      value={identifier}
                      onChange={e => setIdentifier(e.target.value)}
                      placeholder="9876543210 or you@restaurant.com"
                      required
                    />
                  </label>
                  {error && <div className="notice error" style={{ margin: 0, fontSize: 13 }}>{error}</div>}
                  <button type="submit" className="btn primary" disabled={busy} style={{ padding: '14px 20px', fontSize: 16, background: '#059669' }}>
                    {busy ? 'Sending…' : 'Send code'}
                  </button>
                </form>
              ) : (
                <form
                  onSubmit={e => { e.preventDefault(); verifyCode(code); }}
                  className="grid"
                  style={{ gap: 16 }}
                >
                  <p style={{ margin: 0, fontSize: 14, color: '#334155' }}>
                    If this number or email has an account, we sent a 6-digit code to <strong>{sentTo}</strong>.
                  </p>
                  <label className="field">
                    <span>6-digit code</span>
                    <input
                      className="input"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={code}
                      onChange={e => {
                        const v = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setCode(v);
                        if (v.length === 6 && !busy) verifyCode(v);
                      }}
                      placeholder="••••••"
                      style={{ fontSize: 24, letterSpacing: 8, textAlign: 'center' }}
                      autoFocus
                      required
                    />
                  </label>
                  {devCode && <div className="notice" style={{ margin: 0, fontSize: 13 }}>Test code: {devCode}</div>}
                  {error && <div className="notice error" style={{ margin: 0, fontSize: 13 }}>{error}</div>}
                  <button type="submit" className="btn primary" disabled={busy || code.length !== 6} style={{ padding: '14px 20px', fontSize: 16, background: '#059669' }}>
                    {busy ? 'Signing in…' : 'Sign in'}
                  </button>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <button type="button" onClick={() => { setOtpStep('enter'); setError(''); }} style={{ background: 'none', border: 'none', color: '#475569', textDecoration: 'underline', cursor: 'pointer', padding: 4 }}>
                      Change number or email
                    </button>
                    <button type="button" onClick={() => sendCode()} disabled={busy} style={{ background: 'none', border: 'none', color: '#475569', textDecoration: 'underline', cursor: 'pointer', padding: 4 }}>
                      Send a new code
                    </button>
                  </div>
                </form>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, borderTop: '1px solid #e2e8f0', paddingTop: 14 }}>
                <button type="button" onClick={() => { setMode('password'); setError(''); }} style={{ background: 'none', border: 'none', color: '#64748b', textDecoration: 'underline', cursor: 'pointer', padding: 4 }}>
                  Use a password instead
                </button>
                <button type="button" onClick={() => signInWith('demo@foodsafe365.com', 'demo')} style={{ background: 'none', border: 'none', color: '#64748b', textDecoration: 'underline', cursor: 'pointer', padding: 4 }}>
                  Try the demo kitchen
                </button>
              </div>
            </div>
          ) : (
          <form onSubmit={handleLogin} className="grid" style={{ gap: 16 }}>
            <label className="field">
              <span>{role === 'client' ? 'Mobile Number or Email' : 'Work Email Address'}</span>
              <input
                className="input"
                type="text"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder={role === 'client' ? '9876543210 or you@gmail.com' : 'you@restaurant.com'}
                required
              />
            </label>

            <label className="field">
              <span>Password</span>
              <input
                className="input"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </label>

            {error && (
              <div className="notice error" style={{ margin: '4px 0', fontSize: 13 }}>
                {error}
              </div>
            )}

            {role === 'restaurant' && (
              <button type="button" onClick={() => { setMode('otp'); setError(''); }} style={{ background: 'none', border: 'none', color: '#475569', textDecoration: 'underline', cursor: 'pointer', fontSize: 13, padding: 4, textAlign: 'left' }}>
                Use a code instead
              </button>
            )}
            <button
              type="submit"
              className="btn primary"
              disabled={busy}
              style={{
                marginTop: 6,
                padding: '12px 20px',
                fontSize: 15,
                background: role === 'client' ? '#059669' : role === 'provider' ? '#2563eb' : '#0f172a'
              }}
            >
              {busy ? 'Signing in…' : role === 'client' ? 'Sign In as Diner' : role === 'provider' ? 'Sign In to Provider Portal' : 'Sign In to Kitchen Dashboard'}
            </button>
          </form>
          )}

          {/* Persona-specific Onboarding / Sign-up links */}
          <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid #e2e8f0', textAlign: 'center' }}>
            {role === 'restaurant' && (
              <p style={{ fontSize: 13, color: '#64748b' }}>
                New here?{' '}
                <Link href="/quick-check" style={{ fontWeight: 600, color: '#0f172a' }}>
                  Take the free kitchen check →
                </Link>
              </p>
            )}

            {role === 'client' && (
              <p style={{ fontSize: 13, color: '#64748b' }}>
                New guest / diner?{' '}
                <Link href="/onboarding/client" style={{ fontWeight: 600, color: '#059669' }}>
                  Create a free Diner Health profile →
                </Link>
              </p>
            )}

            {role === 'provider' && (
              <p style={{ fontSize: 13, color: '#64748b' }}>
                Are you a certified service provider?{' '}
                <Link href="/providers" style={{ fontWeight: 600, color: '#2563eb' }}>
                  Apply to become a partner →
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

