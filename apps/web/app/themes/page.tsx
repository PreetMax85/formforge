import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import ThemeDemo from '~/components/theme/ThemeDemo';

export const metadata: Metadata = {
  title: 'Themes | FormForge',
  description: 'Try every FormForge theme on a real two-question form.',
};

/** Public page to try each theme full screen. Nothing typed here is sent anywhere. */
export default function ThemesPage() {
  return (
    <main>
      <ThemeDemo
        className="h-dvh"
        lead={
          <Link href="/" className="flex items-center gap-1.5 text-sm text-[#b4b4bf] hover:text-white">
            <ArrowLeft size={14} aria-hidden="true" />
            FormForge
          </Link>
        }
      />
    </main>
  );
}
