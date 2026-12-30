'use client';

import { use, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

interface FormLayoutProps {
  children: ReactNode;
  params:   Promise<{ id: string }>;
}

const TABS = [
  { label: 'Overview',  path: '' },
  { label: 'Builder',   path: '/builder' },
  { label: 'Responses', path: '/responses' },
  { label: 'Drop-off',  path: '/insights' },
  { label: 'Settings',  path: '/settings' },
] as const;

/** Frame for a form's pages. The builder brings its own top bar, so the tabs step aside there. */
export default function FormLayout({ children, params }: FormLayoutProps) {
  const { id } = use(params);
  const pathname = usePathname();
  const base = `/dashboard/forms/${id}`;

  return (
    <div className="flex h-dvh flex-col bg-[#101013] text-[#ededf0]">
      {!pathname.endsWith('/builder') && (
        <nav aria-label="Form" className="flex h-13 shrink-0 items-stretch overflow-x-auto border-b border-[#26262c] px-2 text-[13px] sm:px-4">
          <Link
            href="/dashboard"
            className="mr-2 flex shrink-0 items-center gap-1.5 px-2 text-[#a9a9b4] hover:text-[#ededf0] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#9b9cff]"
          >
            <ArrowLeft size={14} aria-hidden="true" /> All forms
          </Link>
          {TABS.map(({ label, path }) => (
            <Link
              key={label}
              href={base + path}
              aria-current={pathname === base + path ? 'page' : undefined}
              className="flex shrink-0 items-center border-b-2 border-transparent px-3 text-[#a9a9b4] transition-colors hover:text-[#ededf0] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#9b9cff] aria-[current]:border-[#9b9cff] aria-[current]:text-[#ededf0]"
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </div>
  );
}
