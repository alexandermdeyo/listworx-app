'use client';

import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { TOUR_STOPS, type TourStop } from '@/lib/onboarding-tour';
import { ExternalLink, X } from 'lucide-react';

type Rect = { top: number; left: number; width: number; height: number };

const POPUP_WIDTH = 340;
const POPUP_HEIGHT = 290; // generous estimate, used only for placement
const GAP = 12;

function findTarget(stop: TourStop): HTMLElement | null {
  if (stop.targetKind === 'nav') {
    const el = document.querySelector<HTMLElement>(`[data-nav-id="${stop.target}"]`);
    // The sidebar slides off screen on phones; fall back to a centered pop up there.
    const r = el?.getBoundingClientRect();
    if (el && r && r.width > 0 && r.left >= 0 && r.right <= window.innerWidth) return el;
    // On phones the menu is behind the menu button; point at that instead.
    return document.querySelector<HTMLElement>('[aria-label="Open menu"]');
  }
  return document.getElementById(stop.target);
}

/**
 * Guided walkthrough of the contractor dashboard (onboarding Step 2).
 * Each stop switches to its tab, scrolls its target into view, outlines it,
 * and shows a small pop up beside it with Back, Next and Skip.
 */
export default function GuidedTour({
  open,
  onTab,
  onDone,
  publicProfileUrl,
}: {
  open: boolean;
  onTab: (tab: TourStop['tab']) => void;
  /** Called once when the tour ends: 'finished' after the last stop, 'skipped' otherwise. */
  onDone: (outcome: 'finished' | 'skipped') => void;
  publicProfileUrl: string;
}) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const stop = TOUR_STOPS[index];

  useEffect(() => {
    if (open) setIndex(0);
  }, [open]);

  // Show the stop's tab, wait for the target to render, then measure it.
  useEffect(() => {
    if (!open || !stop) return;
    onTab(stop.tab);
    setRect(null);
    let tries = 0;
    const timer = window.setInterval(() => {
      const el = findTarget(stop);
      if (el || ++tries > 15) {
        window.clearInterval(timer);
        if (el) {
          // Nav items stay put; page sections scroll to the top so the pop up fits below them.
          if (stop.targetKind === 'element') {
            // Scroll the page so the section sits just under the sticky top bar. Done twice:
            // the tab that just opened can still be laying out (images, fonts) the first time.
            const scrollToTarget = () => {
              const target = findTarget(stop);
              if (!target) return;
              const top = window.scrollY + target.getBoundingClientRect().top - 76;
              window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
            };
            window.setTimeout(scrollToTarget, 150);
            window.setTimeout(scrollToTarget, 700);
          }
          window.setTimeout(() => measure(), 400);
        }
      }
    }, 100);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index]);

  const measure = useCallback(() => {
    const el = stop && findTarget(stop);
    if (!el) return setRect(null);
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [stop]);

  useLayoutEffect(() => {
    if (!open) return;
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    // Smooth scrolling and late-loading content move the target; keep following it.
    const follow = window.setInterval(measure, 200);
    return () => {
      window.clearInterval(follow);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, measure]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone('skipped');
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index]);

  if (!open || !stop) return null;

  const last = index === TOUR_STOPS.length - 1;
  function next() {
    if (last) onDone('finished');
    else setIndex((i) => i + 1);
  }

  // Place the pop up beside the target: right of it if there's room (sidebar items),
  // otherwise below, otherwise above. Without a target, center it.
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
  const width = Math.min(POPUP_WIDTH, vw - 24);
  let style: React.CSSProperties = { width, left: (vw - width) / 2, top: Math.max(12, vh / 2 - POPUP_HEIGHT / 2) };
  if (rect) {
    const bottom = rect.top + rect.height;
    const right = rect.left + rect.width;
    const left = Math.min(Math.max(12, rect.left), vw - width - 12);
    if (stop.targetKind === 'nav' && right + GAP + width < vw) {
      style = { width, left: right + GAP, top: Math.min(Math.max(12, rect.top - 20), vh - POPUP_HEIGHT - 12) };
    } else if (bottom + GAP + POPUP_HEIGHT < vh) {
      style = { width, left, top: bottom + GAP };
    } else if (rect.top - GAP - POPUP_HEIGHT > 0) {
      style = { width, left, top: rect.top - GAP - POPUP_HEIGHT };
    } else if (right + GAP + width < vw) {
      style = { width, left: right + GAP, top: Math.max(12, Math.min(rect.top, vh - POPUP_HEIGHT - 12)) };
    } else {
      // Target fills the screen (phones): pin the pop up to the bottom.
      style = { width, left: (vw - width) / 2, top: Math.max(12, vh - POPUP_HEIGHT - 12) };
    }
  }

  // Never let the pop up leave the screen.
  style.top = Math.min(Math.max(12, Number(style.top)), Math.max(12, vh - POPUP_HEIGHT - 12));

  // Rendered at the page root so it sits above the sidebar and header.
  return createPortal(
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {/* Dim the page, leaving a lit outline around the target */}
      {rect ? (
        <div
          className="pointer-events-none fixed rounded-xl ring-4 ring-brand-orange transition-all duration-300"
          style={{
            top: rect.top - 6,
            left: rect.left - 6,
            width: rect.width + 12,
            height: Math.min(rect.height, vh) + 12,
            boxShadow: '0 0 0 9999px rgba(10, 24, 48, 0.55)',
          }}
        />
      ) : (
        <div className="fixed inset-0" style={{ backgroundColor: 'rgba(10, 24, 48, 0.55)' }} />
      )}

      <div className="fixed rounded-2xl border border-brand-line bg-white p-5 text-brand-ink shadow-2xl" style={style}>
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-bold uppercase tracking-wide text-brand-orange">
            Step {index + 1} of {TOUR_STOPS.length}
          </p>
          <button type="button" onClick={() => onDone('skipped')} aria-label="Close the tour" className="-mr-1 -mt-1 rounded p-1 text-gray-400 hover:text-gray-700">
            <X className="h-4 w-4" />
          </button>
        </div>
        <h2 id="tour-title" className="mt-1 text-lg font-extrabold leading-snug">{stop.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-700">{stop.body}</p>
        {stop.link === 'public-profile' && publicProfileUrl && (
          <a href={publicProfileUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-orange hover:underline">
            Preview my profile <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={() => onDone('skipped')} className="text-sm font-medium text-gray-500 hover:text-gray-800">
            Skip
          </button>
          <div className="flex gap-2">
            {index > 0 && (
              <button type="button" onClick={() => setIndex((i) => i - 1)} className="h-9 rounded-lg border border-gray-300 px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50">
                Back
              </button>
            )}
            <button type="button" onClick={next} className="h-9 rounded-lg bg-brand-orange px-4 text-sm font-bold text-white hover:bg-brand-orange-hover">
              {last ? 'Done' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
