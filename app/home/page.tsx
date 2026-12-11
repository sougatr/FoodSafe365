'use client';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Mail,
  ShieldCheck,
  Thermometer,
  Users,
  AlertTriangle,
  Home as HomeIcon,
  QrCode,
  Store,
  Wrench,
  Award,
  Star,
  Clock,
  Layers,
  Droplets,
  HeartPulse
} from 'lucide-react';
import { useEffect, useState, useMemo } from 'react';
import {
  FOODSAFE28,
  AppPhase1State,
  PHASE1_STORAGE_KEY,
  isScheduledCheck,
  calculateDailyBadge,
  BadgeResult
} from '@/lib/foodsafety28';
import ThemeToggle from '@/components/ThemeToggle';
import LanguageSelector from '@/components/LanguageSelector';
import { useLanguage } from '@/lib/vernacular';
import GlobalHeader from '@/components/GlobalHeader';

export default function Home() {
  const { lang, t } = useLanguage();
  const [data, setData] = useState<AppPhase1State>({});

  useEffect(() => {
    const read = () => {
      try {
        const d = JSON.parse(localStorage.getItem(PHASE1_STORAGE_KEY) || '{}');
        setData(d);
        if (!d.dinerRatings || d.dinerRatings.length === 0) {
          fetch('/api/v1/customer-feedback?demo=true')
            .then(res => res.json())
            .then(json => {
              if (json.data?.ratings) {
                const current = JSON.parse(localStorage.getItem(PHASE1_STORAGE_KEY) || '{}');
                current.dinerRatings = json.data.ratings;
                localStorage.setItem(PHASE1_STORAGE_KEY, JSON.stringify(current));
                setData(current);
              }
            })
            .catch(() => {});
        }
      } catch {
        setData({});
      }
    };
    read();
    window.addEventListener('foodsaf365:update', read);
    return () => window.removeEventListener('foodsaf365:update', read);
  }, []);

  const scheduled = useMemo(() => FOODSAFE28.filter(isScheduledCheck), []);
  const badge: BadgeResult = useMemo(() => {
    return calculateDailyBadge(data.checks || {}, data.issues || [], scheduled);
  }, [data, scheduled]);

  const badgeIcon = badge.tone === 'good' ? <CheckCircle2 size={26} /> : <AlertTriangle size={26} />;
  const progressPercent = scheduled.length > 0 ? Math.round((badge.counts.submitted / scheduled.length) * 100) : 0;
  const allDinerRatings = data.dinerRatings || [];
  const dinerRatings = useMemo(() => {
    if (typeof window !== 'undefined') {
      const activeOutlet = localStorage.getItem('foodsafe365_outlet_id');
      if (activeOutlet && activeOutlet !== 'all') {
        const filtered = allDinerRatings.filter(r => r.outletId === activeOutlet);
        if (filtered.length > 0) return filtered;
      }
    }
    return allDinerRatings;
  }, [allDinerRatings]);
  const dinerAvg = dinerRatings.length > 0
    ? (dinerRatings.reduce((acc, r) => acc + (r.overallScore || 5), 0) / dinerRatings.length).toFixed(1)
    : '4.8';

  const shifts = [
    { key: 'opening', icon: '🌅', title: 'Opening', when: 'Before cooking starts', mins: '2–3 min' },
    { key: 'active', icon: '🍳', title: 'During service', when: 'Mid-day', mins: '2–3 min' },
    { key: 'closing', icon: '🌙', title: 'Closing', when: 'After service', mins: '2–3 min' },
    { key: 'specialized', icon: '🧪', title: 'Weekly and special', when: 'Once a week', mins: '5 min' }
  ];

  return (
    <main>
      <GlobalHeader />
      <div style={{ background: 'var(--surface, #ffffff)', borderBottom: '1px solid var(--border, #e2e8f0)', padding: '10px 16px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <Link href="/checks" className="btn secondary" style={{ fontSize: 12.5, padding: '6px 12px' }}>{t('nav.checks')}</Link>
          <Link href="/actions" className="btn secondary" style={{ fontSize: 12.5, padding: '6px 12px' }}>{t('nav.actions')}</Link>
          <Link href="/records" className="btn secondary" style={{ fontSize: 12.5, padding: '6px 12px' }}>{t('nav.records')}</Link>
          <Link href="/manager" className="btn secondary" style={{ fontSize: 12.5, padding: '6px 12px' }}>{t('nav.manager')}</Link>
          <Link href="/ai-copilot" className="btn secondary" style={{ fontSize: 12.5, padding: '6px 12px' }}>{t('nav.aiCopilot')}</Link>
        </div>
      </div>

      <div className="container manager-shell" style={{ paddingTop: 24, paddingBottom: 96, maxWidth: 760 }}>
        {/* One status card, one main button */}
        <section
          className="card"
          style={{
            padding: '22px 22px 20px',
            border: badge.tone === 'good' ? '2px solid #a7f3d0' : '2px solid #fde68a',
            background: 'linear-gradient(145deg, #ffffff 0%, #f0fdf4 100%)'
          }}
        >
          <p className="eyebrow" style={{ color: 'var(--green-dark)', fontWeight: 800, margin: 0 }}>{t('hero.dailyStatus')}</p>
          <h1 style={{ fontSize: 'clamp(24px, 6vw, 32px)', fontWeight: 900, color: '#0f172a', margin: '4px 0 12px', lineHeight: 1.2 }}>
            {badge.status}
          </h1>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
            <span>{lang === 'hi' ? 'शिफ्ट प्रगति' : lang === 'mr' ? 'शिफ्ट प्रगती' : 'Done today'}</span>
            <span>{badge.counts.submitted}/{badge.counts.scheduled} · {progressPercent}%</span>
          </div>
          <div className="progress" style={{ height: 8, margin: '0 0 12px' }}>
            <span style={{ width: `${progressPercent}%` }} />
          </div>
          <p style={{ margin: '0 0 16px', fontSize: 14, color: '#334155' }}>
            {lang === 'hi' ? 'खुले अलर्ट:' : lang === 'mr' ? 'सक्रिय अलर्ट:' : 'Open alerts:'}{' '}
            <strong style={{ color: badge.counts.openAlerts > 0 ? '#dc2626' : '#059669' }}>{badge.counts.openAlerts}</strong>
          </p>
          <Link className="btn primary" href="/checks" style={{ width: '100%', justifyContent: 'center', padding: '14px 18px', fontSize: 16 }}>
            {t('action.startToday')} <ArrowRight size={18} />
          </Link>
        </section>

        {/* Shift shortcuts: name, time, one button */}
        <section style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: 18, margin: '0 0 10px', color: '#0f172a' }}>Pick a shift</h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {shifts.map(s => (
              <Link
                key={s.key}
                href={`/checks?shift=${s.key}`}
                className="card"
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', textDecoration: 'none', color: 'inherit', border: '1.5px solid #e2e8f0' }}
              >
                <span style={{ fontSize: 24 }}>{s.icon}</span>
                <span style={{ flex: 1 }}>
                  <strong style={{ display: 'block', fontSize: 15.5, color: '#0f172a' }}>{s.title}</strong>
                  <span className="muted" style={{ fontSize: 13 }}>{s.when} · {s.mins}</span>
                </span>
                <ArrowRight size={18} color="#059669" />
              </Link>
            ))}
          </div>
        </section>

        <footer className="home-footer" style={{ marginTop: 28 }}>
          <Link href="/contact">Help</Link>
          <Link href="/showcase">Your kitchen badge</Link>
          <span style={{ marginLeft: 'auto', color: 'var(--muted)' }}>© FoodSafe365</span>
        </footer>
      </div>
    </main>
  );
}
