import type { Metadata } from 'next';
import ThemeGallery from './ThemeGallery';

export const metadata: Metadata = {
  title: 'Themes | FormForge',
  description: 'Try every FormForge theme on a real two-question form.',
};

/** Public page to try each theme. Nothing typed here is sent anywhere. */
export default function ThemesPage() {
  return <ThemeGallery />;
}
