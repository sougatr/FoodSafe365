'use client';
import Link from 'next/link';
import GlobalHeader from '@/components/GlobalHeader';
import NextStepBar from '@/components/NextStepBar';

const principles = [
 ['1','Identify hazards','Identify biological, chemical, physical and allergen hazards in the food process.'],
 ['2','Identify where control is essential','Identify the steps where control is essential to prevent, eliminate or reduce a hazard.'],
 ['3','Set safe limits','Use the approved, validated limits for each food process.'],
 ['4','Monitor controls','Define what is checked, how it is checked and when it is checked.'],
 ['5','Correct deviations','Act when a control is outside its approved limit or a food-safety requirement is not met.'],
 ['6','Verify','Confirm that controls and corrective actions are working as intended.'],
 ['7','Keep records','Maintain traceable evidence of checks, deviations, corrections and verification.'],
];

export default function HaccpControls(){
 return (
  <main style={{ minHeight: '100vh', background: 'var(--bg, #F7F8F5)' }}>
    <GlobalHeader />

    <div className="container" style={{ maxWidth: 720, margin: '0 auto', paddingTop: 28, paddingBottom: 32 }}>
    <div className="breadcrumb"><Link href="/">Home</Link> › How it works</div>
    <h1>Three steps. Every day.</h1>
    <p className="lead">You do not need to learn HACCP. FoodSafe365 handles it in the background.</p>

    <div className="card" style={{marginTop:20}}>
      <div className="flow-row"><span>Check</span><span>→</span><span>Fix</span><span>→</span><span>Record</span></div>
      <p className="muted" style={{marginBottom:0}}>Check your kitchen, fix what is wrong, and keep a record.</p>
    </div>

    <details className="card" style={{marginTop:20}}>
      <summary style={{fontWeight:800, cursor:'pointer'}}>See the 7 HACCP principles</summary>
      <div style={{marginTop:14, display:'grid', gap:12}}>
        {principles.map(([n,title,text])=>(
          <div key={n} style={{display:'flex',gap:12,alignItems:'flex-start'}}>
            <div className="step-number">{n}</div>
            <div><strong>{title}</strong><p className="muted" style={{margin:'2px 0 0'}}>{text}</p></div>
          </div>
        ))}
      </div>
    </details>
  </div>

  <NextStepBar href="/quick-check" label="Take the free 20-question check" />
  </main>
 );
}
