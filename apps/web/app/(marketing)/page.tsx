import Link from 'next/link';
import ThemeDemo from '~/components/theme/ThemeDemo';

export const metadata = {
  title:       'FormForge: forms people enjoy finishing',
  description: 'One question at a time, in a theme that builds as they answer. Try one without an account.',
};

/** What the product does, in the order a creator meets it. Only things it does today. */
const FACTS = [
  ['You write on the form itself', 'The builder is your form in its theme. Click a title, a question or an option and type. There is no separate settings screen to translate back from.'],
  ['People answer one thing at a time', 'Ten question types, rules that show or hide a question, and a layout made for phones and keyboards.'],
  ['Publishing is one button', 'You get a link and a QR code. Later edits stay private until you publish them.'],
  ['Then you read the answers', 'Responses as they arrive, a breakdown of every choice question and a chart over time.'],
] as const;

export default function LandingPage() {
  return (
    <main className="bg-[#101013] pt-14 text-[#ededf0]">
      <section className="mx-auto grid max-w-[1320px] gap-8 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[minmax(0,0.62fr)_minmax(0,1fr)] lg:items-center lg:gap-12 lg:py-14">
        <div>
          <h1 className="text-balance font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.08] tracking-[-0.025em] sm:text-5xl xl:text-6xl">
            Make a form people enjoy finishing.
          </h1>
          <p className="mt-5 max-w-md text-[17px] leading-7 text-[#b4b4bf]">
            It asks one question at a time, in a theme that builds as they answer. The one here works:
            switch themes, answer it and press Submit. Nothing is sent.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/signup" className="rounded-lg bg-[#ededf0] px-5 py-3 text-sm font-semibold text-[#101013] hover:bg-white">
              Make your own
            </Link>
            <Link href="/explore" className="text-sm text-[#b4b4bf] underline underline-offset-4 hover:text-white">
              See published forms
            </Link>
          </div>
        </div>
        <ThemeDemo className="h-[760px] overflow-hidden rounded-2xl border border-[#2a2a31] shadow-2xl shadow-black/50 sm:h-[660px]" />
      </section>

      <section aria-labelledby="how" className="mx-auto max-w-[1320px] px-4 pb-20 sm:px-6">
        <h2 id="how" className="sr-only">How it works</h2>
        <dl className="border-t border-[#2a2a31]">
          {FACTS.map(([term, detail]) => (
            <div key={term} className="grid gap-2 border-b border-[#2a2a31] py-6 md:grid-cols-[minmax(0,0.62fr)_minmax(0,1fr)] md:gap-12">
              <dt className="font-[family-name:var(--font-display)] text-xl font-medium tracking-[-0.01em]">{term}</dt>
              <dd className="max-w-xl leading-7 text-[#b4b4bf]">{detail}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-10 text-[#b4b4bf]">
          FormForge is a portfolio project and free to use.{' '}
          <Link href="/signup" className="text-[#ededf0] underline underline-offset-4">Make a form</Link>.
        </p>
      </section>
    </main>
  );
}
