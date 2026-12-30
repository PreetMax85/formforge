'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink, Pencil, QrCode } from 'lucide-react';
import { trpc } from '~/trpc/client';
import { FormHealthScore } from '~/components/analytics/FormHealthScore';
import {
  AnswerCounts, DropoffSummary, InsightCards, OptionBreakdowns, TimeSeries,
} from '~/components/analytics/AnalyticsComponents';
import { BUTTON, BUTTON_PRIMARY } from '~/components/builder/ui';
import { PanelSkeleton } from '~/components/dashboard/Panel';
import QRCodeModal from '~/components/shared/QRCodeModal';
import LoadingScreen from '~/components/shared/LoadingScreen';
import { useDelayedLoading } from '~/lib/hooks/useDelayedLoading';

interface NoResponsesYetProps {
  isPublished: boolean;
  viewCount:   number;
  builderHref: string;
  onCopyLink:  () => void;
  copied:      boolean;
}

/**
 * Replaces every analytics panel while a form has no responses: one clear
 * next step instead of zeros and a page of empty charts.
 * Keyed on responses rather than status, because an unpublished form goes
 * back to draft but keeps the responses it collected.
 */
function NoResponsesYet({ isPublished, viewCount, builderHref, onCopyLink, copied }: NoResponsesYetProps) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-[#26262c] bg-[#17171a] px-6 py-16 text-center">
      <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold">No responses yet</h2>
      <p className="mb-5 mt-2 max-w-md text-[13px] leading-6 text-[#a9a9b4]">
        {isPublished
          ? `Your form is live${viewCount > 0 ? ` and has been opened ${viewCount.toLocaleString()} time${viewCount === 1 ? '' : 's'}` : ''}. Share the link to start collecting responses; charts appear here after the first one.`
          : 'This form is a draft. Publish it from the builder and share the link; charts appear here after the first response.'}
      </p>
      {isPublished ? (
        <button type="button" onClick={onCopyLink} className={BUTTON_PRIMARY}>
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy link'}
        </button>
      ) : (
        <Link href={builderHref} className={BUTTON_PRIMARY}>Open builder</Link>
      )}
    </div>
  );
}

export default function FormOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: formId } = use(params);

  const [granularity, setGranularity] = useState<'day' | 'week' | 'month'>('day');
  const [copied,  setCopied]  = useState(false);
  const [qrOpen,  setQrOpen]  = useState(false);
  const [origin,  setOrigin]  = useState('');

  const formQuery       = trpc.forms.byId.useQuery({ id: formId });
  const statsQuery      = trpc.analytics.formStats.useQuery({ formId });
  const healthQuery     = trpc.analytics.healthScore.useQuery({ formId });
  const dropoffQuery    = trpc.analytics.questionDropoff.useQuery({ formId });
  const timeSeriesQuery = trpc.analytics.timeSeries.useQuery({ formId, granularity });
  const insightsQuery   = trpc.analytics.insights.useQuery({ formId });
  const breakdownQuery  = trpc.analytics.fieldBreakdown.useQuery({ formId });

  const showLoading = useDelayedLoading(formQuery.isLoading);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  if (formQuery.error) {
    return <p role="alert" className="p-6 text-sm text-[#ff9b9b]">Couldn’t load this form: {formQuery.error.message}</p>;
  }
  if (formQuery.isLoading) {
    return showLoading ? <LoadingScreen variant="inline" message="Loading overview…" /> : null;
  }
  if (!formQuery.data) {
    return <p className="p-6 text-sm text-[#a9a9b4]">Form not found.</p>;
  }

  const form        = formQuery.data.data;
  const stats       = statsQuery.data?.data;
  const live        = form.status === 'published';
  const builderHref = `/dashboard/forms/${formId}/builder`;
  const publicUrl   = `${origin}/f/${form.slug}`;
  const failed      = [statsQuery, healthQuery, dropoffQuery, timeSeriesQuery, insightsQuery, breakdownQuery].some((q) => q.error);

  function copyLink() {
    void navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const figures = [
    { label: 'Responses',       value: (stats?.totalResponses ?? form.responseCount).toLocaleString() },
    { label: 'Views',           value: form.viewCount.toLocaleString() },
    { label: 'Completion rate', value: stats ? `${Math.round(stats.completionRate * 100)}%` : '–' },
    { label: 'Last 7 days',     value: stats ? stats.recentResponses.toLocaleString() : '–' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 text-[#ededf0] sm:px-6">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold leading-snug [overflow-wrap:anywhere]">{form.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-[#a9a9b4]">
            <span className={live ? 'text-[#7fd6a4]' : 'text-[#ffc46b]'}>{live ? 'Published' : form.status === 'archived' ? 'Archived' : 'Draft'}</span>
            <span className="[overflow-wrap:anywhere]">/f/{form.slug}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* A form that was never published has no link worth handing out. */}
          {(live || form.publishedAt) && (
            <>
              <button type="button" onClick={() => setQrOpen(true)} className={BUTTON}>
                <QrCode size={14} aria-hidden="true" /> QR code
              </button>
              <button type="button" onClick={copyLink} className={BUTTON}>
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy link'}
              </button>
            </>
          )}
          {live && (
            <a href={`/f/${form.slug}`} target="_blank" rel="noopener" className={BUTTON}>
              <ExternalLink size={14} aria-hidden="true" /> View live
            </a>
          )}
          <Link href={builderHref} className={BUTTON_PRIMARY}>
            <Pencil size={14} aria-hidden="true" /> Edit form
          </Link>
        </div>
      </header>

      {form.responseCount === 0 ? (
        <NoResponsesYet isPublished={live} viewCount={form.viewCount} builderHref={builderHref} onCopyLink={copyLink} copied={copied} />
      ) : (
        <>
          <dl className="mb-6 grid grid-cols-2 gap-y-5 rounded-xl border border-[#26262c] bg-[#17171a] py-5 lg:grid-cols-4">
            {figures.map(({ label, value }) => (
              <div key={label} className="flex flex-col-reverse px-5 lg:border-l lg:border-[#26262c] lg:first:border-l-0">
                <dt className="mt-1 text-[13px] text-[#a9a9b4]">{label}</dt>
                <dd className="font-[family-name:var(--font-display)] text-2xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>

          {failed && (
            <p role="alert" className="mb-6 rounded-lg border border-[#6b5a2a] bg-[#211c10] px-4 py-3 text-sm text-[#f0dca0]">
              Some of these numbers couldn’t be loaded. Refresh the page to try again.
            </p>
          )}

          <div className="grid gap-4 lg:grid-cols-3">
            {dropoffQuery.isLoading ? <PanelSkeleton className="lg:col-span-2" /> : !dropoffQuery.error && (
              <DropoffSummary data={dropoffQuery.data?.data} href={`/dashboard/forms/${formId}/insights`} className="lg:col-span-2" />
            )}
            {insightsQuery.isLoading ? <PanelSkeleton /> : !insightsQuery.error && (
              <InsightCards insights={insightsQuery.data?.data ?? []} />
            )}
            {timeSeriesQuery.isLoading ? <PanelSkeleton className="lg:col-span-2" /> : !timeSeriesQuery.error && (
              <TimeSeries data={timeSeriesQuery.data?.data ?? []} granularity={granularity} onGranularityChange={setGranularity} className="lg:col-span-2" />
            )}
            {statsQuery.isLoading || healthQuery.isLoading ? <PanelSkeleton /> : stats && !healthQuery.error && (
              <FormHealthScore score={healthQuery.data?.data ?? null} stats={stats} />
            )}
          </div>

          <h2 className="mb-4 mt-10 font-[family-name:var(--font-display)] text-lg font-semibold">What people answered</h2>
          <div className="grid items-start gap-4 md:grid-cols-2">
            {stats && <AnswerCounts counts={stats.answerCounts} submitted={stats.totalResponses} />}
            {breakdownQuery.isLoading ? <PanelSkeleton /> : <OptionBreakdowns data={breakdownQuery.data?.data ?? []} />}
          </div>
        </>
      )}

      <QRCodeModal isOpen={qrOpen} onClose={() => setQrOpen(false)} url={publicUrl} formTitle={form.title} />
    </div>
  );
}
