'use client';
import Link from 'next/link';
import { Thermometer, ChevronRight, ChevronLeft, Home } from 'lucide-react';

import GlobalHeader from '@/components/GlobalHeader';
import NextStepBar from '@/components/NextStepBar';

const controls = [
  ['storage', '🧊', 'Storage', 'Keep chilled, frozen and stored foods at the right temperature and protected from contamination.'],
  ['cooking', '🍳', 'Cooking', 'Achieve the applicable food-specific cooking core temperature and time.'],
  ['cooling', '❄️', 'Cooling', 'Cool high-risk cooked food quickly and safely (≤21°C in 2h, ≤5°C in next 2h) before refrigeration.'],
  ['holding', '♨️', 'Hot & Cold Holding', 'Hold hot food (≥65°C veg, ≥70°C non-veg) and cold food (≤5°C) safely during service.'],
  ['reheating', '↻', 'Reheating', 'Reheat cooked food to ≥75°C for at least 2 minutes with direct heat before service.'],
  ['thawing', '💧', 'Thawing', 'Thaw frozen food hygienically (refrigerator ≤5°C or microwave) and prevent unsafe holding.'],
];

export default function TemperatureControls() {
  return (
    <main>
      <GlobalHeader />

      <div className="container" style={{ paddingTop: 20 }}>
        <div className="checks-nav">
          <Link href="/" className="muted nav-link">
            <ChevronLeft size={18} /> Home
          </Link>
          <span className="muted">Temperature Controls</span>
        </div>

        <h1>Temperature Controls</h1>
        <p className="lead">
          Six temperatures to check and record every day.
        </p>
        <p className="muted" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '12px 0 0', fontSize: 13 }}>
          <Thermometer size={16} /> Based on FSSAI food-service standards.
        </p>

        <div className="grid" style={{ marginTop: 28 }}>
          {controls.map(([slug, icon, title, summary]) => (
            <Link key={slug} href={`/temperature-controls/${slug}`} className="card control-card">
              <div className="control-icon">{icon}</div>
              <div style={{ flex: 1 }}>
                <h2 style={{ margin: '0 0 6px' }}>{title}</h2>
                <p className="muted" style={{ margin: 0 }}>{summary}</p>
              </div>
              <ChevronRight />
            </Link>
          ))}
        </div>

      </div>
      <NextStepBar href="/checks" label="Start today’s checks" />
    </main>
  );
}
