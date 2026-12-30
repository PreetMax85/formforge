'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { QRCodeSVG } from 'qrcode.react';
import { X } from 'lucide-react';
import { BUTTON_QUIET } from '~/components/builder/ui';

interface QRCodeModalProps {
  isOpen:    boolean;
  url:       string;
  formTitle: string;
  onClose:   () => void;
}

export default function QRCodeModal({ isOpen, url, formTitle, onClose }: QRCodeModalProps) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(300px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#34343c] bg-[#18181c] p-5 text-[#ededf0]">
          <div className="mb-4 flex items-start justify-between gap-2">
            <Dialog.Title className="min-w-0 text-base font-semibold [overflow-wrap:anywhere]">{formTitle}</Dialog.Title>
            <Dialog.Close aria-label="Close" className={BUTTON_QUIET}><X size={16} aria-hidden="true" /></Dialog.Close>
          </div>
          <div className="rounded-lg bg-white p-4"><QRCodeSVG value={url} className="h-auto w-full" /></div>
          <Dialog.Description className="mt-3 text-center text-[13px] text-[#a9a9b4]">Scan to open this form</Dialog.Description>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
