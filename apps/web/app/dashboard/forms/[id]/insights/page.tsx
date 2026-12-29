'use client';

import { use } from 'react';
import type { DropoffInsights, QuestionDropoff } from '@repo/shared';
import { trpc } from '~/trpc/client';
import LoadingScreen from '~/components/shared/LoadingScreen';
import { useDelayedLoading } from '~/lib/hooks/useDelayedLoading';

/** Fewer people than this leaving one question could easily be chance. */
const CLEAR_LOSS = 5;

const percent = (share: number) => `${Math.round(share * 100)}%`;
const seconds = (ms: number) => (ms < 10_000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms / 1000)} s`);
const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`;
const name = (q: QuestionDropoff) => q.label || 'Untitled question';

function Headline({ data }: { data: DropoffInsights }) {
  const worst = data.questions.find((q) => q.fieldId === data.worstFieldId);
  const small = data.visits < data.minimumVisits;
  const anyLeft = data.questions.some((q) => q.left > 0);
  const clear = worst && !small && worst.left >= CLEAR_LOSS;

  return (
    <header>
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold leading-snug">
        {!anyLeft ? 'Nobody has left partway yet.'
          : small ? 'Too early to name a problem question.'
          : !clear ? 'No question stands out yet.'
          : <>Question {worst.number} loses the most people: “{name(worst)}”</>}
      </h1>
      <p className="mt-2 text-sm leading-6 text-[#b4b4bf]">
        {clear && <>{worst.left} of the {worst.reached} who reached it left there ({percent(worst.left / worst.reached)}). </>}
        Based on {data.visits} {data.visits === 1 ? 'visit' : 'visits'} in the last 90 days, {data.submitted} of them submitted.
        {data.inProgress > 0 && <> {data.inProgress} more may still be answering and are not counted.</>}
      </p>
      {small && data.visits > 0 && (
        <p role="note" className="mt-3 rounded-lg border border-[#6b5a2a] bg-[#211c10] px-4 py-3 text-sm text-[#f0dca0]">
          With fewer than {data.minimumVisits} visits, one person can change the picture completely. Treat the numbers below as anecdotes.
          {worst && <> So far {people(worst.left)} left at question {worst.number}.</>}
        </p>
      )}
    </header>
  );
}

function Row({ question, worst }: { question: QuestionDropoff; worst: boolean }) {
  const { reached, left, leaveRange, medianMs, earlier } = question;
  const stayed = reached ? (reached - left) / reached : 0;

  return (
    <li className={`rounded-lg border p-4 ${worst ? 'border-[#f0a35e]' : 'border-[#2a2a31]'}`}>
      <p className="text-sm font-medium">{question.number}. {name(question)}</p>
      {reached === 0 ? (
        <p className="mt-1 text-xs text-[#a9a9b4]">No visits have reached this question yet.</p>
      ) : (
        <>
          <div aria-hidden="true" className="mt-3 flex h-2 overflow-hidden rounded-full bg-[#f0a35e]">
            <div className="bg-[#6f7cf5]" style={{ width: percent(stayed) }} />
          </div>
          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#a9a9b4]">
            <div className="flex gap-1.5"><dt>Reached</dt><dd className="text-[#ededf0]">{reached}</dd></div>
            <div className="flex gap-1.5">
              <dt>Left here</dt>
              <dd className="text-[#ededf0]">
                {left} ({percent(left / reached)}{leaveRange && `, likely ${percent(leaveRange.low)} to ${percent(leaveRange.high)}`})
              </dd>
            </div>
            {medianMs !== null && (
              <div className="flex gap-1.5"><dt>Typical time</dt><dd className="text-[#ededf0]">{seconds(medianMs)}</dd></div>
            )}
          </dl>
        </>
      )}
      {earlier && (
        <p className="mt-2 text-xs leading-5 text-[#a9a9b4]">
          Before you reworded it, {earlier.left} of {earlier.reached} left here. The two wordings were shown at different times,
          so something else may explain a difference.
        </p>
      )}
    </li>
  );
}

/** Where respondents hesitate or give up, one question at a time. */
export default function InsightsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: formId } = use(params);
  const query = trpc.analytics.questionDropoff.useQuery({ formId }, { staleTime: 0 });
  const showLoading = useDelayedLoading(query.isLoading);
  const data = query.data?.data;

  if (query.isLoading) {
    if (!showLoading) return null;
    return <LoadingScreen variant="inline" message="Loading drop-off…" />;
  }
  if (query.error) {
    return <p role="alert" className="p-6 text-sm text-[#ff9b9b]">Couldn’t load drop-off: {query.error.message}</p>;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 text-[#ededf0]">
      {!data || data.visits + data.inProgress === 0 ? (
        <header>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold">No visits recorded yet.</h1>
          <p className="mt-2 text-sm text-[#b4b4bf]">Share your published form. Where people stop will show up here.</p>
        </header>
      ) : (
        <>
          <Headline data={data} />
          <p className="mt-6 flex gap-4 text-xs text-[#a9a9b4]">
            <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-2 w-4 rounded-full bg-[#6f7cf5]" /> Carried on or submitted</span>
            <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-2 w-4 rounded-full bg-[#f0a35e]" /> Left here</span>
          </p>
          <ol className="mt-3 flex flex-col gap-3">
            {data.questions.map((q) => (
              <Row
                key={q.fieldId}
                question={q}
                worst={q.fieldId === data.worstFieldId && data.visits >= data.minimumVisits && q.left >= CLEAR_LOSS}
              />
            ))}
          </ol>
        </>
      )}

      <section className="mt-10 border-t border-[#2a2a31] pt-5 text-xs leading-5 text-[#a9a9b4]">
        <h2 className="mb-1 font-semibold text-[#ededf0]">What is recorded</h2>
        <p>
          For each visit to the live form: a random number, the day, which questions were shown, how long each was on
          screen, the question’s wording, and whether it was submitted. These records hold no answers, names, IP
          addresses or browser details. Visitors whose browser asks not to be tracked are not recorded. Anyone who can
          open the form could send made-up visits, so treat this as a guide, not an audit. Records older than 90 days
          are deleted the next time the form is visited or this page is opened.
        </p>
      </section>
    </div>
  );
}
