'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';

/**
 * One clear "what to do next" button, pinned to the bottom of the screen.
 * Use one per page, so a visitor never has to hunt for the next step.
 */
export default function NextStepBar({
  href,
  label,
  note
}: {
  href: string;
  label: string;
  note?: string;
}) {
  useEffect(() => {
    // Lets the global styles lift the floating Help button above this bar
    document.body.classList.add('has-next-bar');
    return () => document.body.classList.remove('has-next-bar');
  }, []);

  return (
    <div className="next-step-bar">
      {note ? <span className="next-step-note">{note}</span> : null}
      <Link href={href} className="next-step-btn">
        <span>{label}</span>
        <ArrowRight size={18} />
      </Link>
    </div>
  );
}
