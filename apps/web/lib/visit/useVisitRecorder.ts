'use client';

import { useEffect, useRef, useState } from 'react';
import { API_URL } from '~/lib/api-url';
import { VisitRecorder, type VisitSnapshot } from './recorder';

/** Browsers set these when a person asks not to be measured. */
function asksNotToBeTracked(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true || nav.doNotTrack === '1';
}

function createRecorder(slug: string): VisitRecorder {
  const key = `formforge-visit-${slug}`;
  let resume: VisitSnapshot | null = null;
  try {
    resume = JSON.parse(sessionStorage.getItem(key) ?? 'null') as VisitSnapshot | null;
  } catch {
    // Blocked or unreadable storage: start a new visit.
  }
  return new VisitRecorder({
    slug,
    resume,
    newId: () => crypto.randomUUID(),
    now: () => performance.now(),
    save: (visit) => {
      try {
        if (visit) sessionStorage.setItem(key, JSON.stringify(visit));
        else sessionStorage.removeItem(key);
      } catch {
        // Best effort.
      }
    },
    send: (report) => {
      // keepalive lets the report leave as the tab closes. Losing one is fine.
      void fetch(`${API_URL}/trpc/analytics.recordVisit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(report),
        keepalive: true,
      }).catch(() => {});
    },
  });
}

/**
 * Records, anonymously, which question a visitor is on and for how long.
 * Returns whether it is recording, so the form can say so.
 */
export function useVisitRecorder(slug: string, enabled: boolean, fieldId: string | null, submitted: boolean): boolean {
  const recorder = useRef<VisitRecorder | null>(null);
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    if (!enabled || asksNotToBeTracked()) return;
    // Kept across effect re-runs; after a submission the next answer is a new visit.
    recorder.current ??= createRecorder(slug);
    setRecording(true);
    const pause = () => recorder.current?.pause();
    const visibility = () => (document.hidden ? pause() : recorder.current?.resume());
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', pause);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', pause);
    };
  }, [slug, enabled]);

  useEffect(() => {
    if (!recording) return;
    if (submitted) {
      recorder.current?.submitted();
      recorder.current = null;
    } else if (fieldId) {
      recorder.current ??= createRecorder(slug);
      recorder.current.show(fieldId);
    }
  }, [recording, fieldId, submitted, slug]);

  return recording;
}
