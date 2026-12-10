'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  QrCode,
  Star,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Search,
  ChevronRight,
  Home,
  User,
  ExternalLink,
  Sparkles,
  Utensils,
  Clock,
  ArrowRight,
  Store,
  Building2
} from 'lucide-react';
import {
  PHASE1_STORAGE_KEY,
  AppPhase1State,
  DinerSafetyRating,
  DinerIncidentReport
} from '@/lib/foodsafety28';
import GlobalHeader from '@/components/GlobalHeader';

export interface FoodBusinessCard {
  id: string;
  name: string;
  businessType: 'Restaurant' | 'Restaurant / Club' | 'Club' | 'Grocery Store' | 'Supermarket' | 'Café' | 'Bakery' | 'Other';
  location: string;
  category: string;
  status: 'ACTIVE' | 'UNCLAIMED' | 'DISCOVERED';
  score: string;
  reviews: number;
  lastCheck?: string;
  highlights: string[];
}

export default function DinerDashboard() {
  const [dinerUser, setDinerUser] = useState<any>({ name: 'Rahul Sharma', city: 'Mumbai', diet: 'Food Enthusiast' });
  const [ratings, setRatings] = useState<DinerSafetyRating[]>([]);
  const [incidents, setIncidents] = useState<DinerIncidentReport[]>([]);
  const [selectedTable, setSelectedTable] = useState('Table 4');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const u = localStorage.getItem('foodsafe365_diner_user');
      if (u) {
        try {
          setDinerUser(JSON.parse(u));
        } catch {}
      }

      const raw = localStorage.getItem(PHASE1_STORAGE_KEY);
      if (raw) {
        try {
          const state: AppPhase1State = JSON.parse(raw);
          setRatings(state.dinerRatings || []);
          setIncidents(state.dinerIncidents || []);
        } catch {}
      }
    }
  }, []);

  const SAMPLE_BUSINESSES: FoodBusinessCard[] = [
    {
      id: 'leopold-cafe',
      name: 'Leopold Cafe & Bar',
      businessType: 'Restaurant',
      location: 'Colaba Causeway, Mumbai',
      category: 'Heritage Cafe & Restaurant',
      status: 'UNCLAIMED',
      score: '4.6',
      reviews: 620,
      highlights: ['Customer Feedback Enabled', 'Heritage Dining', 'Central Colaba']
    },
    {
      id: 'freshmart-supermarket',
      name: 'FreshMart Supermarket',
      businessType: 'Supermarket',
      location: 'Bandra West, Mumbai',
      category: 'Fresh Produce, Dairy & Groceries',
      status: 'UNCLAIMED',
      score: '4.4',
      reviews: 310,
      highlights: ['Cold Storage Dairy', 'Fresh Produce Misting', 'Shopper Feedback Enabled']
    },
    {
      id: 'abc-grocery',
      name: 'ABC Grocery',
      businessType: 'Grocery Store',
      location: 'Andheri East, Mumbai',
      category: 'Neighborhood Kirana & Packaged Goods',
      status: 'UNCLAIMED',
      score: '4.3',
      reviews: 145,
      highlights: ['Pest Controlled Storage', 'Daily Expiry Check', 'Customer Voice Enabled']
    },
    {
      id: 'the-tibetan-kitchen',
      name: 'The Tibetan Kitchen',
      businessType: 'Restaurant',
      location: 'Fort, Mumbai',
      category: 'Himalayan & Asian Specialties',
      status: 'UNCLAIMED',
      score: '4.5',
      reviews: 180,
      highlights: ['Steam Cooking Controls', 'Filtered Water', 'Customer Ratings Open']
    },
    {
      id: 'the-table',
      name: 'The Table',
      businessType: 'Restaurant',
      location: 'Colaba, Mumbai',
      category: 'Fine Dining & Farm-to-Table',
      status: 'ACTIVE',
      score: '4.9',
      reviews: 320,
      lastCheck: 'Today, 09:30 AM',
      highlights: ['Cold Room < 5°C OK', 'Staff Stool Tested', 'Pest-Free Verified']
    },
    {
      id: 'abc-restaurant',
      name: 'ABC Restaurant',
      businessType: 'Restaurant',
      location: 'Bandra West, Mumbai',
      category: 'Multi-Cuisine · Dine-in',
      status: 'ACTIVE',
      score: '4.8',
      reviews: 142,
      lastCheck: 'Today, 09:15 AM',
      highlights: ['Cold Room < 5°C OK', 'Reheating ≥ 75°C', 'Daily Sanitized']
    }
  ];

  const filteredBusinesses = SAMPLE_BUSINESSES.filter(b => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      b.name.toLowerCase().includes(q) ||
      b.businessType.toLowerCase().includes(q) ||
      b.location.toLowerCase().includes(q) ||
      b.category.toLowerCase().includes(q)
    );
  });

  return (
    <main style={{ minHeight: '100vh', background: '#f8fafc', paddingBottom: 60 }}>
      <GlobalHeader />

      <div className="container" style={{ maxWidth: 960, paddingTop: 28 }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <h1 style={{ fontSize: 'clamp(24px, 5vw, 32px)', margin: '0 0 8px', color: '#0f172a' }}>
            Tell a kitchen what you noticed
          </h1>
          <p style={{ margin: 0, fontSize: 16, color: '#475569' }}>
            Pick a place. Share quick feedback.
          </p>
        </div>

        <section style={{ marginBottom: 32 }}>
          <div style={{
            background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: 12,
            padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16
          }}>
            <Search size={18} color="#64748b" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search a place or area"
              style={{ border: 'none', outline: 'none', fontSize: 15, width: '100%', background: 'transparent' }}
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 14 }}>
                ✕
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
            {filteredBusinesses.map(r => (
              <div key={r.id} className="card" style={{ padding: 18 }}>
                <h3 style={{ fontSize: 17, margin: '0 0 4px', color: '#0f172a' }}>{r.name}</h3>
                <div className="muted" style={{ fontSize: 13, margin: '0 0 14px' }}>
                  <MapPin size={12} style={{ display: 'inline', marginRight: 3 }} />
                  {r.businessType} · {r.location}
                </div>
                <Link
                  href={`/qr/${r.id}`}
                  className="btn primary"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 46, fontSize: 15, background: '#059669' }}
                >
                  Give feedback <ArrowRight size={16} />
                </Link>
              </div>
            ))}
          </div>

          {filteredBusinesses.length === 0 && (
            <div className="card" style={{ padding: 24, textAlign: 'center' }}>
              <p className="muted" style={{ margin: 0, fontSize: 14 }}>
                No match for &ldquo;<strong>{searchQuery}</strong>&rdquo;. Try another name or area.
              </p>
            </div>
          )}

          <p className="muted" style={{ fontSize: 12, margin: '14px 0 0', textAlign: 'center' }}>
            &ldquo;Unclaimed&rdquo; only means the place hasn&apos;t joined FoodSafe365 yet. It does not mean unsafe.
          </p>
        </section>

        {(ratings.length > 0 || incidents.length > 0) && (
          <details>
            <summary style={{ fontSize: 15, fontWeight: 800, cursor: 'pointer', padding: '10px 0' }}>My past feedback</summary>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
              {/* Ratings List */}
              {ratings.map(item => (
                <div key={item.id} className="card" style={{ padding: 16, borderLeft: '4px solid #059669' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong>{item.outletName}</strong>
                    <span style={{ fontWeight: 800, color: '#059669', fontSize: 14 }}>{item.overallScore}★</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>
                    {item.tableNumber || 'Visit'} · {new Date(item.createdAt).toLocaleDateString()}
                  </div>
                  <div style={{ fontSize: 11, color: '#334155', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span>Cleanliness: {item.scores.cleanliness}★</span>
                    <span>Staff: {item.scores.staffHygiene}★</span>
                    <span>Temp &amp; Freshness: {item.scores.foodFreshness}★</span>
                    <span>Water/Basin: {item.scores.safeWater}★</span>
                    <span>Post-Meal Stomach Comfort: {item.scores.washroom}★</span>
                  </div>
                  {item.feedback && (
                    <p style={{ margin: '8px 0 0', fontSize: 12, fontStyle: 'italic', color: '#475569' }}>
                      &ldquo;{item.feedback}&rdquo;
                    </p>
                  )}
                </div>
              ))}

              {/* Incidents List */}
              {incidents.map(inc => (
                <div key={inc.id} className="card" style={{ padding: 16, borderLeft: '4px solid #dc2626' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span className="pill action" style={{ fontSize: 10, padding: '2px 6px' }}>
                      GRIEVANCE #{inc.id}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#991b1b' }}>
                      {inc.status.toUpperCase()}
                    </span>
                  </div>
                  <strong style={{ fontSize: 14, display: 'block', margin: '4px 0 2px' }}>
                    {inc.category.replace('_', ' ').toUpperCase()}
                  </strong>
                  <p style={{ fontSize: 12, color: '#475569', margin: '0 0 6px' }}>
                    {inc.description}
                  </p>
                  <div style={{ fontSize: 11, color: '#64748b' }}>
                    {inc.outletName} ({inc.tableNumber}) · {new Date(inc.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </details>
        )}
      </div>
    </main>
  );
}
