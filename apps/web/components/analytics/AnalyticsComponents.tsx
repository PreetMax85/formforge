'use client';

import Link from 'next/link';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, AlertCircle, Info, TrendingDown, TrendingUp, Zap } from 'lucide-react';
import type { AnswerCount, DropoffInsights, FormInsight, OptionBreakdown } from '@repo/shared';
import Panel, { PanelEmpty } from '~/components/dashboard/Panel';
import { readDropoff } from '~/lib/analytics/dropoff';

const percentOf = (part: number, whole: number) => (whole > 0 ? Math.min(Math.round((part / whole) * 100), 100) : 0);

/** One labelled bar. The numbers are text, so the bar itself is decoration. */
function BarRow({ label, value, percent, highlight = false }: { label: string; value: string; percent: number; highlight?: boolean }) {
  return (
    <li>
      <div className="mb-1.5 flex items-baseline justify-between gap-4 text-[13px]">
        <span className="min-w-0 text-[#ededf0] [overflow-wrap:anywhere]">{label}</span>
        <span className="shrink-0 tabular-nums text-[#a9a9b4]">{value}</span>
      </div>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-[#2c2c33]">
        <div className={`h-full rounded-full ${highlight ? 'bg-[#f0a35e]' : 'bg-[#6f7cf5]'}`} style={{ width: `${percent}%` }} />
      </div>
    </li>
  );
}

/* ── Where people leave ─────────────────────────────────────────────── */

/** The Drop-off tab in brief: the same verdict, and how many left at each question. */
export function DropoffSummary({ data, href, className }: { data: DropoffInsights | undefined; href: string; className?: string }) {
  if (!data || data.visits === 0) {
    return (
      <Panel title="Where people leave" className={className}>
        <PanelEmpty>
          No finished visits recorded yet. This needs people opening the live form, so older responses do not count towards it.
        </PanelEmpty>
      </Panel>
    );
  }
  const { headline, worst } = readDropoff(data);

  return (
    <Panel
      title="Where people leave"
      className={className}
      action={<Link href={href} className="text-[13px] text-[#b3b4ff] underline underline-offset-4 hover:text-white">See details</Link>}
    >
      <p className="font-[family-name:var(--font-display)] text-lg font-semibold leading-snug text-[#ededf0]">{headline}</p>
      <p className="mt-1 text-[13px] text-[#a9a9b4]">
        {data.visits} {data.visits === 1 ? 'visit' : 'visits'} in the last 90 days, {data.submitted} submitted.
      </p>
      <ol className="mt-5 flex flex-col gap-3.5">
        {data.questions.map((q) => (
          <BarRow
            key={q.fieldId}
            label={`${q.number}. ${q.label || 'Untitled question'}`}
            value={q.reached ? `${q.left} of ${q.reached} left` : 'Not reached'}
            percent={percentOf(q.left, q.reached)}
            highlight={q.fieldId === worst?.fieldId}
          />
        ))}
      </ol>
    </Panel>
  );
}

/* ── Responses over time ────────────────────────────────────────────── */

type Granularity = 'day' | 'week' | 'month';

interface TimeSeriesProps {
  data: { date: string; count: number }[];
  granularity: Granularity;
  onGranularityChange: (granularity: Granularity) => void;
  className?: string;
}

const AXIS_TICK = { fontSize: 11, fill: '#a9a9b4' };

/** Buckets are calendar dates, so they are formatted in UTC and never shift a day. */
const formatBucket = (date: string, granularity: Granularity) =>
  new Date(date).toLocaleDateString('en-GB', {
    timeZone: 'UTC', month: 'short', ...(granularity === 'month' ? { year: 'numeric' } : { day: 'numeric' }),
  });

export function TimeSeries({ data, granularity, onGranularityChange, className }: TimeSeriesProps) {
  return (
    <Panel
      title="Responses in the last 30 days"
      className={className}
      action={
        <div role="group" aria-label="Group by" className="flex rounded-md border border-[#34343c] p-0.5">
          {(['day', 'week', 'month'] as const).map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={g === granularity}
              onClick={() => onGranularityChange(g)}
              className="rounded px-2.5 py-1 text-xs capitalize text-[#a9a9b4] hover:text-[#ededf0] focus-visible:outline-2 focus-visible:outline-[#9b9cff] aria-pressed:bg-[#34343c] aria-pressed:text-[#ededf0]"
            >
              {g}
            </button>
          ))}
        </div>
      }
    >
      {data.length === 0 ? (
        <PanelEmpty>No responses in the last 30 days.</PanelEmpty>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} margin={{ left: -20, right: 0, top: 4, bottom: 0 }}>
            <CartesianGrid stroke="#26262c" vertical={false} />
            <XAxis dataKey="date" tick={AXIS_TICK} axisLine={false} tickLine={false} minTickGap={16} tickFormatter={(v: string) => formatBucket(v, granularity)} />
            <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: '#22222a' }}
              contentStyle={{ background: '#22222a', border: '1px solid #34343c', borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: '#a9a9b4' }}
              itemStyle={{ color: '#ededf0' }}
              labelFormatter={(v) => formatBucket(String(v), granularity)}
              formatter={(v) => [String(v), 'Responses']}
            />
            <Bar dataKey="count" fill="#6f7cf5" radius={[4, 4, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </Panel>
  );
}

/* ── Insights ───────────────────────────────────────────────────────── */

const INSIGHT_ICONS: Record<FormInsight['icon'], React.ElementType> = {
  'trending-up':   TrendingUp,
  'trending-down': TrendingDown,
  'alert-circle':  AlertCircle,
  'zap':           Zap,
  'activity':      Activity,
  'info':          Info,
};

const INSIGHT_COLORS: Record<FormInsight['type'], string> = {
  positive: 'text-[#7fd6a4]',
  warning:  'text-[#f0a35e]',
  neutral:  'text-[#a9a9b4]',
};

/** Rule-based notes from generateFormInsightsSummary. */
export function InsightCards({ insights, className }: { insights: FormInsight[]; className?: string }) {
  return (
    <Panel title="Worth knowing" className={className}>
      {insights.length === 0 ? (
        <PanelEmpty>Nothing to point out yet.</PanelEmpty>
      ) : (
        <ul className="flex flex-col gap-4">
          {insights.map((insight) => {
            const Icon = INSIGHT_ICONS[insight.icon];
            return (
              <li key={insight.message} className="flex items-start gap-3 text-[13px] leading-5 text-[#ededf0]">
                <Icon size={16} aria-hidden="true" className={`mt-0.5 shrink-0 ${INSIGHT_COLORS[insight.type]}`} />
                {insight.message}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

/* ── What people answered ───────────────────────────────────────────── */

/** How many of the people who submitted answered each question. */
export function AnswerCounts({ counts, submitted, className }: { counts: AnswerCount[]; submitted: number; className?: string }) {
  return (
    <Panel title="Questions people answered" className={className}>
      {counts.length === 0 ? (
        <PanelEmpty>Every question on this form depends on an earlier answer.</PanelEmpty>
      ) : (
        <>
          <ol className="flex flex-col gap-3.5">
            {counts.map((c) => (
              <BarRow key={c.fieldId} label={c.label || 'Untitled question'} value={`${c.answered} of ${submitted}`} percent={percentOf(c.answered, submitted)} />
            ))}
          </ol>
          <p className="mt-4 text-xs leading-5 text-[#a9a9b4]">
            Of the people who submitted. Questions shown only after certain answers are left out.
          </p>
        </>
      )}
    </Panel>
  );
}

function optionLabel(value: string, fieldType: string): string {
  if (fieldType !== 'checkbox') return value;
  return value === 'true' ? 'Yes' : value === 'false' ? 'No' : value;
}

/** How the answers split, for every question with a fixed set of options. */
export function OptionBreakdowns({ data }: { data: OptionBreakdown[] }) {
  return data.map((field) => {
    const total = field.options.reduce((sum, o) => sum + o.count, 0);
    return (
      <Panel key={field.fieldId} title={field.fieldLabel || 'Untitled question'}>
        {total === 0 ? (
          <PanelEmpty>No answers yet.</PanelEmpty>
        ) : (
          <ul className="flex flex-col gap-3.5">
            {field.options.map((o) => {
              const percent = percentOf(o.count, total);
              return <BarRow key={o.value} label={optionLabel(o.value, field.fieldType)} value={`${o.count} (${percent}%)`} percent={percent} />;
            })}
          </ul>
        )}
        {field.fieldType === 'multi_select' && total > 0 && (
          <p className="mt-4 text-xs text-[#a9a9b4]">People could pick several, so shares are of {total} picks.</p>
        )}
      </Panel>
    );
  });
}
