'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';

interface AuthShellProps {
  title:    string;
  children: ReactNode;
  footer:   ReactNode;
}

/** The frame around the log in, sign up and recovery forms. Presentation only. */
export default function AuthShell({ title, children, footer }: AuthShellProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#101013] px-4 py-10 text-[#ededf0]">
      <div className="w-full max-w-[400px]">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2 text-[15px] font-semibold">
          {/* eslint-disable-next-line @next/next/no-img-element -- a tiny static SVG */}
          <img src="/logo.svg" alt="" width={24} height={24} />
          FormForge
        </Link>
        <div className="overflow-hidden rounded-xl border border-[#2a2a31] bg-[#151518]">
          <div className="px-6 pb-6 pt-6">
            <h1 className="mb-5 font-[family-name:var(--font-display)] text-xl font-semibold">{title}</h1>
            {children}
          </div>
          <div className="flex items-center justify-between border-t border-[#2a2a31] px-6 py-3.5">{footer}</div>
        </div>
      </div>
    </main>
  );
}
