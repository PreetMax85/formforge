'use client';

import Link from 'next/link';
import { ArrowLeft, Check, CloudOff, ExternalLink, Eye, Loader2, RotateCcw, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import type { SaveStatus } from '~/lib/draft/saveController';
import { SIGNED_OUT } from '~/lib/draft/saveDraftRequest';
import { BUTTON, BUTTON_PRIMARY, BUTTON_QUIET, MUTED } from './ui';

interface TopBarProps {
  formId: string;
  title: string;
  status: SaveStatus;
  statusMessage: string | null;
  canDiscard: boolean;
  liveUrl: string | null;
  publishLabel: string;
  /** Edits exist that cannot reach the server right now. */
  unsavable: boolean;
  onReload: () => void;
  onDiscard: () => void;
  onPreview: () => void;
  onPublish: () => void;
}

/** What autosave is doing, and the way out when it cannot. */
function SaveState({ status, statusMessage, onReload }: Pick<TopBarProps, 'status' | 'statusMessage' | 'onReload'>) {
  const signedOut = status === 'error' && statusMessage === SIGNED_OUT;
  const state = {
    saved:    { icon: Check,         text: 'Saved' },
    unsaved:  { icon: Loader2,       text: 'Saving…' },
    saving:   { icon: Loader2,       text: 'Saving…' },
    offline:  { icon: CloudOff,      text: 'Offline. Changes are kept in this tab.' },
    conflict: { icon: TriangleAlert, text: 'Changed in another tab.' },
    error:    { icon: TriangleAlert, text: signedOut ? 'Signed out.' : statusMessage ?? "Couldn't save." },
  }[status];
  const Icon = state.icon;
  const problem = status === 'offline' || status === 'conflict' || status === 'error';

  return (
    <div className={`flex min-w-0 items-center gap-2 text-xs ${problem ? 'text-[#ffc46b]' : MUTED}`}>
      <span role="status" aria-live="polite" className="flex min-w-0 items-center gap-1.5">
        <Icon size={13} aria-hidden="true" className={`shrink-0 ${Icon === Loader2 ? 'animate-spin motion-reduce:animate-none' : ''}`} />
        <span className={problem ? 'leading-4' : 'sr-only sm:not-sr-only'}>{state.text}</span>
      </span>
      {status === 'conflict' && <button type="button" onClick={onReload} className="shrink-0 underline">Reload</button>}
      {signedOut && (
        // A new tab, so what is on screen survives; the next edit saves again.
        <a href="/login" target="_blank" rel="noopener" className="shrink-0 underline">Log in</a>
      )}
    </div>
  );
}

export default function TopBar(props: TopBarProps) {
  return (
    <header className="flex h-13 shrink-0 items-center gap-2 border-b border-[#26262c] px-2 sm:px-3">
      <Link
        href={`/dashboard/forms/${props.formId}`}
        aria-label="Back to form overview"
        className={BUTTON_QUIET}
        // In-app navigation skips the browser's "Leave site?" prompt.
        onClick={(e) => { if (props.unsavable && !window.confirm('Your latest changes are not saved. Leave anyway?')) e.preventDefault(); }}
      >
        <ArrowLeft size={16} aria-hidden="true" />
      </Link>
      <h1 className="hidden max-w-[24ch] truncate text-sm font-semibold md:block">{props.title || 'Untitled form'}</h1>
      <SaveState status={props.status} statusMessage={props.statusMessage} onReload={props.onReload} />

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        {props.canDiscard && (
          <button
            type="button"
            aria-label="Discard changes"
            className={BUTTON_QUIET}
            onClick={() => toast('Discard changes since the last publish?', { action: { label: 'Discard', onClick: props.onDiscard } })}
          >
            <RotateCcw size={14} aria-hidden="true" /> <span className="hidden lg:inline">Discard changes</span>
          </button>
        )}
        {props.liveUrl && (
          <a href={props.liveUrl} target="_blank" rel="noopener noreferrer" aria-label="View live" className={BUTTON_QUIET}>
            <ExternalLink size={14} aria-hidden="true" /> <span className="hidden lg:inline">View live</span>
          </a>
        )}
        <button type="button" aria-label="Preview" className={BUTTON} onClick={props.onPreview}>
          <Eye size={14} aria-hidden="true" /> <span className="hidden sm:inline">Preview</span>
        </button>
        <button type="button" className={BUTTON_PRIMARY} onClick={props.onPublish}>{props.publishLabel}</button>
      </div>
    </header>
  );
}
