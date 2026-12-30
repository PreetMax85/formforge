import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { normalizeThemeKey } from '@repo/shared';
import ThemeDemo from '~/components/theme/ThemeDemo';

export const metadata: Metadata = {
  title: 'Themes | FormForge',
  description: 'Try every FormForge theme on a real two-question form.',
};

/** Public page to try each theme full screen, starting at `?theme=`. Nothing typed here is sent anywhere. */
export default async function ThemesPage({ searchParams }: { searchParams: Promise<{ theme?: string | string[] }> }) {
  const { theme } = await searchParams;
  return (
    <main>
      <ThemeDemo
        className="h-dvh"
        initialTheme={theme === undefined ? undefined : normalizeThemeKey(theme)}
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
