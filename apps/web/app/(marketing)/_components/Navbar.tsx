import Link from 'next/link';
import { API_URL } from '~/lib/api-url';

const LINK = 'rounded-md px-2 py-1.5 text-sm text-[#b4b4bf] hover:text-white';

export default function Navbar() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 h-14 border-b border-[#2a2a31] bg-[#101013]">
      <nav aria-label="Main" className="mx-auto flex h-full max-w-[1320px] items-center gap-2 px-4 sm:px-6">
        <Link href="/" className="mr-auto flex items-center gap-2 text-[15px] font-semibold text-[#ededf0]">
          {/* eslint-disable-next-line @next/next/no-img-element -- a tiny static SVG */}
          <img src="/logo.svg" alt="" width={24} height={24} />
          FormForge
        </Link>
        <Link href="/explore" className={LINK}>Explore</Link>
        <a href={`${API_URL}/docs`} target="_blank" rel="noopener noreferrer" className={`${LINK} hidden sm:block`}>API docs</a>
        <Link href="/login" className={LINK}>Log in</Link>
        <Link href="/signup" className="rounded-md bg-[#ededf0] px-3 py-1.5 text-sm font-semibold text-[#101013] hover:bg-white">
          Sign up
        </Link>
      </nav>
    </header>
  );
}
