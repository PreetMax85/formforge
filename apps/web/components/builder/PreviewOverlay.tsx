'use client';

import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Laptop, Smartphone, X } from 'lucide-react';
import ThemedForm from '~/components/theme/ThemedForm';
import type { FormConfig } from '~/components/form/FormRenderer';
import { useReturnFocus } from './useReturnFocus';
import { BUTTON, BUTTON_QUIET, MUTED } from './ui';

const DEVICES = [
  { id: 'laptop', label: 'Laptop', icon: Laptop },
  { id: 'phone',  label: 'Phone',  icon: Smartphone },
] as const;

/** The real renderer, full screen. Nothing typed here is saved or sent. */
export default function PreviewOverlay({ formConfig, onClose }: { formConfig: FormConfig; onClose: () => void }) {
  const returnFocus = useReturnFocus();
  const [device, setDevice] = useState<(typeof DEVICES)[number]['id']>('laptop');

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Content onCloseAutoFocus={returnFocus} aria-describedby={undefined} className="fixed inset-0 z-50 flex flex-col bg-[#101013] text-[#ededf0]">
          <div className="flex items-center gap-3 border-b border-[#26262c] px-3 py-2">
            <Dialog.Title className="text-sm font-semibold">Preview</Dialog.Title>
            <p className={`hidden text-xs sm:block ${MUTED}`}>Nothing is saved or sent.</p>
            <div role="group" aria-label="Screen size" className="mx-auto flex gap-1">
              {DEVICES.map(({ id, label, icon: Icon }) => (
                <button key={id} type="button" aria-pressed={device === id} onClick={() => setDevice(id)} className={`${BUTTON_QUIET} aria-pressed:bg-[#2a2a31] aria-pressed:text-white`}>
                  <Icon size={14} aria-hidden="true" /> {label}
                </button>
              ))}
            </div>
            <Dialog.Close className={BUTTON}>
              <X size={14} aria-hidden="true" /> Close
            </Dialog.Close>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <div className={device === 'phone' ? 'h-[min(100%-24px,760px)] w-[min(100%,390px)] overflow-hidden rounded-[28px] border border-[#3a3a44]' : 'h-full w-full'}>
              <ThemedForm formConfig={formConfig} mode="preview" />
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
