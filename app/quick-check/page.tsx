'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import GlobalHeader from '@/components/GlobalHeader';
import NextStepBar from '@/components/NextStepBar';
import PracticeVisual, { PracticeKey } from '@/components/PracticeVisual';

type Answer = 'yes' | 'no' | 'unsure';

interface Question {
  q: string;
  pic: PracticeKey;
  fix: string;
  critical?: boolean;
}

// 20 plain-language questions based on common FSSAI Schedule 4 kitchen hygiene requirements.
// "critical" gaps are listed first in the results.
const QUESTIONS: Question[] = [
  { pic: 'fridge', q: 'Do you check and note your fridge temperature every day? (5°C or colder)', fix: 'Put a thermometer in each fridge. Check it twice a day and write it down.', critical: true },
  { pic: 'fridge', q: 'Is your freezer at −18°C or colder?', fix: 'Check the freezer with a thermometer. If it is warmer than −18°C, call for repair.', critical: true },
  { pic: 'probe', q: 'Is cooked food kept hot (65°C or above) until it is served?', fix: 'Keep hot food in a hot-holding unit and check it with a probe thermometer.', critical: true },
  { pic: 'probe', q: 'Do you check that food is cooked to 75°C or more in the centre, using a probe thermometer?', fix: 'Buy a probe thermometer. Check the centre of thick or large items before serving.', critical: true },
  { pic: 'probe', q: 'Is cooked food cooled quickly before it goes into the fridge, not left out for hours?', fix: 'Split big batches into shallow trays so they cool fast, then refrigerate.', critical: true },
  { pic: 'records', q: 'Do you check temperature and expiry dates when deliveries arrive?', fix: 'Check every delivery at the door. Send back anything warm, damaged or out of date.' },
  { pic: 'records', q: 'Do you use oldest stock first and throw away expired food?', fix: 'Label items with dates. Put new stock behind old. Clear expired items every day.' },
  { pic: 'separation', q: 'Is raw food kept apart from cooked food, with raw meat on the lowest shelf?', fix: 'Store raw food below cooked food, in covered containers.', critical: true },
  { pic: 'separation', q: 'Is all food covered, labelled with a date and kept off the floor?', fix: 'Use lidded containers and date labels. Keep everything at least 15 cm above the floor.' },
  { pic: 'separation', q: 'Do you use separate chopping boards and knives for raw and cooked food?', fix: 'Use colour-coded boards and knives so raw and cooked never share.', critical: true },
  { pic: 'fridge', q: 'Is frozen food thawed in the fridge, not on the counter?', fix: 'Plan ahead: move frozen food to the fridge the night before.' },
  { pic: 'probe', q: 'Is frying oil checked and changed on time? (TPC 25% or less)', fix: 'Use a TPC oil meter. Change the oil when it reaches 25%.' },
  { pic: 'handwash', q: 'Is there a working handwash basin with soap and water in the kitchen?', fix: 'Set up a handwash basin with soap and paper towels, and keep it free of clutter.', critical: true },
  { pic: 'staff', q: 'Have all food handlers had a medical fitness check in the last 12 months?', fix: 'Get every food handler checked by a registered doctor once a year and keep the certificate.', critical: true },
  { pic: 'staff', q: 'Has your kitchen supervisor completed FoSTaC food-safety training?', fix: 'Enrol your supervisor in an FSSAI-approved FoSTaC course. A partner on this site can help.' },
  { pic: 'staff', q: 'Do staff wear clean aprons and head covers, and stay home when sick?', fix: 'Give staff clean aprons and caps. Tell them to report illness before starting work.' },
  { pic: 'pest', q: 'Is pest control done regularly, with a record of visits?', fix: 'Hire a licensed pest-control service and keep each visit report on file.', critical: true },
  { pic: 'water', q: 'Is your drinking water safe (purified or tested), and is ice made from that water?', fix: 'Test your water source at least once a year and keep the report. Make ice only from safe water.', critical: true },
  { pic: 'cleaning', q: 'Is the kitchen cleaned every day by a schedule, with food-safe sanitiser?', fix: 'Write a daily cleaning schedule and tick it off. Use food-safe sanitiser on work surfaces.' },
  { pic: 'records', q: 'Could you show your FSSAI licence and daily records to an inspector right now?', fix: 'Display your FSSAI licence. Keep a daily record of temperatures, cleaning and fixes in one place.', critical: true },
];

export default function QuickCheckPage() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);

  const total = QUESTIONS.length;
  const done = answers.length === total;

  const answer = (a: Answer) => {
    setAnswers(prev => [...prev.slice(0, step), a]);
    setStep(s => s + 1);
  };

  const back = () => {
    if (step === 0) return;
    setStep(s => s - 1);
    setAnswers(prev => prev.slice(0, step - 1));
  };

  const restart = () => {
    setStep(0);
    setAnswers([]);
  };

  // ---------- Result ----------
  if (done) {
    const score = answers.filter(a => a === 'yes').length;
    const gaps = QUESTIONS
      .map((item, i) => ({ item, a: answers[i] }))
      .filter(x => x.a !== 'yes')
      .sort((x, y) => Number(!!y.item.critical) - Number(!!x.item.critical));
    const top = gaps.slice(0, 3);
    const rest = gaps.slice(3);

    const band =
      score >= 17
        ? { title: 'Good habits', text: 'Keep them going with a daily record.', color: '#15803d', bg: '#f0fdf4', border: '#86efac' }
        : score >= 11
          ? { title: 'Some gaps to fix', text: 'Start with the fixes below.', color: '#b45309', bg: '#fffbeb', border: '#fcd34d' }
          : { title: 'Start with the basics', text: 'Fix these first. Small steps count.', color: '#b91c1c', bg: '#fef2f2', border: '#fca5a5' };

    return (
      <main style={{ minHeight: '100vh', background: 'var(--bg, #F7F8F5)' }}>
        <GlobalHeader />
        <div className="container" style={{ maxWidth: 640, margin: '0 auto', paddingTop: 24 }}>
          <div style={{ background: band.bg, border: `2px solid ${band.border}`, borderRadius: 16, padding: '22px 20px', textAlign: 'center' }}>
            <div style={{ fontSize: 44, fontWeight: 900, color: band.color, lineHeight: 1 }}>
              {score}<span style={{ fontSize: 22, fontWeight: 700 }}> / {total}</span>
            </div>
            <h1 style={{ fontSize: 22, margin: '8px 0 4px', color: band.color }}>{band.title}</h1>
            <p style={{ margin: 0, fontSize: 15, color: '#334155' }}>{band.text}</p>
          </div>

          {top.length > 0 && (
            <div style={{ marginTop: 22 }}>
              <h2 style={{ fontSize: 18, margin: '0 0 10px' }}>Fix these first</h2>
              <div style={{ display: 'grid', gap: 10 }}>
                {top.map(({ item }, i) => (
                  <div key={item.q} className="card" style={{ padding: '14px 16px' }}>
                    <strong style={{ fontSize: 15, display: 'block', marginBottom: 4 }}>{i + 1}. {item.fix}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {rest.length > 0 && (
            <details style={{ marginTop: 14 }}>
              <summary style={{ cursor: 'pointer', fontWeight: 800, fontSize: 14, padding: '8px 0' }}>
                See {rest.length} more {rest.length === 1 ? 'gap' : 'gaps'}
              </summary>
              <ul style={{ margin: '6px 0 0', paddingLeft: 20, fontSize: 14, color: '#334155', lineHeight: 1.5 }}>
                {rest.map(({ item }) => <li key={item.q} style={{ marginBottom: 6 }}>{item.fix}</li>)}
              </ul>
            </details>
          )}

          <p className="muted" style={{ fontSize: 12.5, margin: '20px 0 0', textAlign: 'center' }}>
            This is a self-check. It is not an FSSAI certificate or an inspection.
          </p>
          <p style={{ textAlign: 'center', margin: '10px 0 100px' }}>
            <button type="button" onClick={restart} style={{ background: 'none', border: 'none', color: '#475569', fontSize: 14, fontWeight: 600, textDecoration: 'underline', cursor: 'pointer', padding: 8 }}>
              Take it again
            </button>
          </p>
        </div>
        <NextStepBar href="/onboarding" label="Create free account to fix these" note="Get a daily checklist and records" />
      </main>
    );
  }

  // ---------- Question ----------
  const current = QUESTIONS[step];
  const btn = (label: string, a: Answer, bg: string, color: string, border: string) => (
    <button
      type="button"
      onClick={() => answer(a)}
      style={{ minHeight: 56, borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: 'pointer', background: bg, color, border: `2px solid ${border}` }}
    >
      {label}
    </button>
  );

  return (
    <main style={{ minHeight: '100vh', background: 'var(--bg, #F7F8F5)' }}>
      <GlobalHeader />
      <div className="container" style={{ maxWidth: 560, margin: '0 auto', paddingTop: 20, paddingBottom: 40 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, minHeight: 36 }}>
          {step > 0 ? (
            <button type="button" onClick={back} style={{ background: 'none', border: 'none', color: '#475569', fontSize: 14, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 0' }}>
              <ArrowLeft size={16} /> Previous question
            </button>
          ) : (
            <Link href="/" style={{ color: '#475569', fontSize: 14, fontWeight: 700, textDecoration: 'none' }}>← Home</Link>
          )}
          <span style={{ fontSize: 14, fontWeight: 800, color: '#475569' }}>{step + 1} of {total}</span>
        </div>

        <div style={{ height: 8, borderRadius: 999, background: '#e2e8f0', overflow: 'hidden', marginBottom: 26 }}>
          <div style={{ width: `${(step / total) * 100}%`, height: '100%', background: '#059669', transition: 'width .2s' }} />
        </div>

        {step === 0 && (
          <p style={{ margin: '0 0 10px', fontSize: 14, color: '#475569', fontWeight: 600 }}>
            Free kitchen check. 20 quick questions. About 2 minutes.
          </p>
        )}

        <div style={{ marginBottom: 18 }}><PracticeVisual name={current.pic} height={130} /></div>
        <h1 style={{ fontSize: 22, lineHeight: 1.35, margin: '0 0 24px', color: '#0f172a' }}>{current.q}</h1>

        <div style={{ display: 'grid', gap: 12 }}>
          {btn('Yes', 'yes', '#059669', '#ffffff', '#059669')}
          {btn('No', 'no', '#ffffff', '#0f172a', '#cbd5e1')}
          {btn('Not sure', 'unsure', '#ffffff', '#475569', '#e2e8f0')}
        </div>
      </div>
    </main>
  );
}
