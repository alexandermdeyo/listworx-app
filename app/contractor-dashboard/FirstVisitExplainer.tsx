'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getFirstVisitSection } from '@/lib/first-visit';
import { onboardingRequest } from './SetupChecklist';
import { CircleHelp as HelpCircle, X } from 'lucide-react';

// One fetch per page load, shared by every explainer on the page.
let seenPromise: Promise<Set<string>> | null = null;
function loadSeen() {
  if (!seenPromise) {
    seenPromise = onboardingRequest('GET')
      .then((c: any) => new Set<string>(c?.sectionsSeen || []))
      .catch(() => new Set<string>(['*'])); // can't tell: stay quiet rather than nag
  }
  return seenPromise;
}

async function markSeen(section: string) {
  const seen = await loadSeen();
  seen.add(section);
  onboardingRequest('POST', 'section_seen', { section }).catch(() => undefined);
}

/** Shows a section's one-time explanation if this contractor has never seen it. */
export async function showFirstVisitIfNew(section: string, show: (key: string) => void) {
  const seen = await loadSeen();
  if (!seen.has('*') && !seen.has(section) && getFirstVisitSection(section)) show(section);
}

/**
 * Onboarding Step 3: a small pop up the first time a contractor opens a dashboard section.
 * OK closes it; Learn More opens the section's help page in a new tab. Either way it's
 * stored as seen and never shows again.
 */
export default function FirstVisitExplainer({
  section,
  suppressed = false,
  forced,
  onClose,
}: {
  /** Section shown on this page or tab (auto mode). */
  section?: string | null;
  /** While true (e.g. during the guided tour) nothing pops up. */
  suppressed?: boolean;
  /** Section to show right now (e.g. a "coming later" menu item that was clicked). */
  forced?: string | null;
  onClose?: () => void;
}) {
  const [active, setActive] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!section || suppressed) return;
    let live = true;
    showFirstVisitIfNew(section, (key) => live && setActive(key));
    return () => {
      live = false;
    };
  }, [section, suppressed]);

  useEffect(() => {
    if (forced && !suppressed) showFirstVisitIfNew(forced, setActive);
  }, [forced, suppressed]);

  const info = active ? getFirstVisitSection(active) : null;
  if (!mounted || !info || suppressed) return null;

  function close() {
    markSeen(info!.key);
    setActive(null);
    onClose?.();
  }

  return createPortal(
    <div className="fixed inset-x-0 bottom-0 z-[55] flex justify-center p-3 sm:bottom-auto sm:top-20 sm:p-4" role="dialog" aria-modal="false" aria-labelledby="first-visit-title">
      <div className="w-full max-w-md rounded-2xl border-2 border-brand-orange bg-white p-5 text-brand-ink shadow-2xl">
        <div className="flex items-start gap-3">
          <HelpCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-brand-orange" />
          <div className="min-w-0 flex-1">
            <h2 id="first-visit-title" className="text-base font-extrabold">{info.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-gray-700">{info.body}</p>
          </div>
          <button type="button" onClick={close} aria-label="Close" className="-mr-1 -mt-1 rounded p-1 text-gray-400 hover:text-gray-700">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <a
            href={`/help/${info.key}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={close}
            className="flex h-10 items-center rounded-lg border border-gray-300 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Learn More
          </a>
          <button type="button" onClick={close} className="h-10 rounded-lg bg-brand-orange px-5 text-sm font-bold text-white hover:bg-brand-orange-hover">
            OK
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
