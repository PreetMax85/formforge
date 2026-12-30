import type { FormStats } from '@repo/shared';
import Panel, { PanelEmpty } from '~/components/dashboard/Panel';

interface FormHealthScoreProps {
  score: number | null;
  stats: FormStats;
}

function Signal({ label, weight, value }: { label: string; weight: string; value: number }) {
  const percent = Math.round(Math.min(Math.max(value, 0), 1) * 100);
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
        <dt className="text-[#ededf0]">{label} <span className="text-[#a9a9b4]">counts for {weight}</span></dt>
        <dd className="tabular-nums text-[#ededf0]">{percent}%</dd>
      </div>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-[#2c2c33]">
        <div className="h-full rounded-full bg-[#6f7cf5]" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/** The 0-100 score and the three signals behind it, weighted as in computeFormHealthScore. */
export function FormHealthScore({ score, stats }: FormHealthScoreProps) {
  if (score === null) {
    return (
      <Panel title="Health score">
        <PanelEmpty>Not enough data for a score yet.</PanelEmpty>
      </Panel>
    );
  }

  return (
    <Panel title="Health score">
      <p className="font-[family-name:var(--font-display)] text-4xl font-semibold tabular-nums text-[#ededf0]">
        {score}<span className="text-base font-normal text-[#a9a9b4]"> / 100</span>
      </p>
      <dl className="mt-5 flex flex-col gap-4">
        <Signal label="Completion" weight="50%" value={stats.completionRate} />
        <Signal label="Pace against last week" weight="35%" value={(stats.recentResponses / Math.max(stats.previousResponses, 1)) * 0.5} />
        <Signal label="Questions answered" weight="15%" value={stats.avgFieldsAnswered / Math.max(stats.totalFields, 1)} />
      </dl>
      <p className="mt-4 text-xs leading-5 text-[#a9a9b4]">Matching last week’s pace scores 50%; doubling it scores 100%.</p>
    </Panel>
  );
}
