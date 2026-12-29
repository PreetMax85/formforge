'use client';

import { useEffect, useRef, useState } from 'react';
import { API_URL } from '~/lib/api-url';
import { VisitRecorder, type VisitSnapshot } from './recorder';

/** Browsers set these when a person asks not to be measured. */
function asksNotToBeTracked(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true || nav.doNotTrack === '1';
}

/** Stored once a tab has submitted, so a reload is not counted as someone leaving. */
const SUBMITTED = 'submitted';

const storageKey = (slug: string) => `formforge-visit-${slug}`;

function stored(slug: string): string | null {
  try {
    return sessionStorage.getItem(storageKey(slug));
  } catch {
    return null; // Blocked storage: start a new visit.
  }
}

function createRecorder(slug: string): VisitRecorder {
  const key = storageKey(slug);
  let resume: VisitSnapshot | null = null;
  try {
    const raw = stored(slug);
    if (raw && raw !== SUBMITTED) resume = JSON.parse(raw) as VisitSnapshot;
  } catch {
    // Unreadable: start a new visit.
  }
  return new VisitRecorder({
    slug,
    resume,
    newId: () => crypto.randomUUID(),
    now: () => performance.now(),
    save: (visit) => {
      try {
        sessionStorage.setItem(key, visit ? JSON.stringify(visit) : SUBMITTED);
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
    if (!enabled || asksNotToBeTracked() || stored(slug) === SUBMITTED) return;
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
      // Leaving by an in-app link fires neither of those.
      pause();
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
      // Opened in a background tab: do not count time nobody is looking.
      if (document.hidden) recorder.current.pause();
      else recorder.current.resume();
    }
  }, [recording, fieldId, submitted, slug]);

  return recording;
}
