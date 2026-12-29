'use client';

import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowRight, Check, Copy, ExternalLink, Globe, Lock, X } from 'lucide-react';
import type { PublishProblem } from '@repo/shared';
import { useReturnFocus } from './useReturnFocus';
import { BUTTON, BUTTON_PRIMARY, BUTTON_QUIET, INPUT, MUTED } from './ui';

export type Visibility = 'public' | 'unlisted';

interface PublishDialogProps {
  problems: PublishProblem[];
  liveUrl: string;
  isUpdate: boolean;
  initialVisibility: Visibility;
  isPublishing: boolean;
  onPublish: (visibility: Visibility) => Promise<boolean>;
  onGoTo: (fieldId: string | null) => void;
  onClose: () => void;
}

const CHOICES = [
  { value: 'unlisted', icon: Lock,  label: 'Unlisted', hint: 'Only people with the link.' },
  { value: 'public',   icon: Globe, label: 'Public',   hint: 'Also listed on the Explore page.' },
] as const;

/** Mounted while open: lists what is missing, publishes, then hands over the link. */
export default function PublishDialog(props: PublishDialogProps) {
  const { problems, liveUrl, isUpdate, isPublishing } = props;
  const returnFocus = useReturnFocus();
  const [visibility, setVisibility] = useState<Visibility>(props.initialVisibility);
  const [published, setPublished] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(liveUrl);
      setCopied(true);
    } catch {
      setCopied(false); // Clipboard blocked: the link is selectable.
    }
  }

  const title = published ? 'Your form is live' : problems.length ? 'Almost ready' : isUpdate ? 'Publish changes' : 'Publish your form';

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) props.onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70" />
        <Dialog.Content
          onCloseAutoFocus={returnFocus}
          className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-32px)] w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[#34343c] bg-[#18181c] p-5 text-[#ededf0]"
        >
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" className={BUTTON_QUIET}><X size={16} aria-hidden="true" /></Dialog.Close>
          </div>
          <Dialog.Description className={`mt-1 text-[13px] ${MUTED}`}>
            {published ? 'Share the link or the QR code.'
              : problems.length ? 'Fix these first:'
              : 'Choose who can find it.'}
          </Dialog.Description>

          {published ? (
            <div className="mt-4 flex flex-col gap-3">
              <div className="flex gap-2">
                <input readOnly aria-label="Form link" value={liveUrl} onFocus={(e) => e.currentTarget.select()} className={INPUT} />
                <button type="button" onClick={copy} className={BUTTON}>
                  {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  <span role="status">{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <div role="img" aria-label="QR code for the form link" className="self-center rounded-lg bg-white p-3">
                <QRCodeSVG value={liveUrl} size={160} />
              </div>
              <a href={liveUrl} target="_blank" rel="noopener noreferrer" className={`${BUTTON_PRIMARY} w-full`}>
                Open form <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          ) : problems.length ? (
            <ul className="mt-3 flex flex-col gap-2">
              {problems.map((p) => (
                <li key={p.message} className="flex items-center justify-between gap-3 rounded-md border border-[#34343c] px-3 py-2 text-[13px]">
                  {p.message}
                  <button type="button" className={`${BUTTON_QUIET} shrink-0`} onClick={() => props.onGoTo(p.fieldId)}>
                    {p.fieldId ? 'Go to question' : 'Go there'} <ArrowRight size={13} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <div role="radiogroup" aria-label="Visibility" className="mt-3 flex flex-col gap-2">
                {CHOICES.map(({ value, icon: Icon, label, hint }) => (
                  <label key={value} className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#34343c] p-3 has-[:checked]:border-[#9b9cff] has-[:checked]:bg-[#23233a] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#9b9cff]">
                    <input type="radio" name="visibility" className="sr-only" checked={visibility === value} onChange={() => setVisibility(value)} />
                    <Icon size={16} aria-hidden="true" className="mt-0.5" />
                    <span>
                      <span className="block text-[13px] font-medium">{label}</span>
                      <span className={`block text-xs ${MUTED}`}>{hint}</span>
                    </span>
                  </label>
                ))}
              </div>
              <button
                type="button"
                className={`${BUTTON_PRIMARY} mt-4 w-full`}
                disabled={isPublishing}
                onClick={async () => { if (await props.onPublish(visibility)) setPublished(true); }}
              >
                {isPublishing ? 'Publishing…' : isUpdate ? 'Publish changes' : 'Publish'}
              </button>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
