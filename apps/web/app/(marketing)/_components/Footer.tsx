import Link from 'next/link';
import { API_URL } from '~/lib/api-url';

const LINK = 'text-sm text-[#b4b4bf] hover:text-white';

export default function Footer() {
  return (
    <footer className="border-t border-[#2a2a31] bg-[#101013] px-4 py-8 sm:px-6">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-6 gap-y-3">
        <p className="mr-auto text-sm text-[#b4b4bf]">FormForge</p>
        <Link href="/explore" className={LINK}>Explore forms</Link>
        <Link href="/themes" className={LINK}>Themes</Link>
        <Link href="/pricing" className={LINK}>Pricing mock-up</Link>
        <a href={`${API_URL}/docs`} target="_blank" rel="noopener noreferrer" className={LINK}>API docs</a>
      </div>
    </footer>
  );
}
