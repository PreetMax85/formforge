import Link from 'next/link';
import { Copy } from 'lucide-react';
import { normalizeThemeKey, parseThemeSettings, themeCssVariables } from '@repo/shared';
import { BUTTON_QUIET } from '~/components/builder/ui';

export interface DashboardForm {
  id: string;
  slug: string;
  status: string;
  theme: string;
  themeSettings: unknown;
  responseCount: number;
  viewCount: number;
  draftTitle: string;
  hasUnpublishedChanges: boolean;
}

interface FormCardProps {
  form: DashboardForm;
  isCloning: boolean;
  onClone: () => void;
}

const STATUS: Record<string, { label: string; color: string }> = {
  published: { label: 'Published', color: 'text-[#7fd6a4]' },
  draft:     { label: 'Draft',     color: 'text-[#ffc46b]' },
  archived:  { label: 'Archived',  color: 'text-[#a9a9b4]' },
};

const LINKS = [
  { label: 'Overview',  path: '' },
  { label: 'Responses', path: '/responses' },
  { label: 'Drop-off',  path: '/insights' },
  { label: 'Settings',  path: '/settings' },
] as const;

const count = (n: number, noun: string) => `${n.toLocaleString()} ${noun}${n === 1 ? '' : 's'}`;

/** A form on the dashboard: its title set in the form's own theme, which opens the builder. */
export default function FormCard({ form, isCloning, onClone }: FormCardProps) {
  const base = `/dashboard/forms/${form.id}`;
  const status = STATUS[form.status] ?? STATUS.draft!;

  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-[#26262c] bg-[#17171a] transition-colors hover:border-[#4a4a55]">
      <Link
        href={`${base}/builder`}
        className="flex min-h-36 flex-col justify-end gap-3 p-5 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#9b9cff]"
        style={{ ...themeCssVariables(normalizeThemeKey(form.theme), parseThemeSettings(form.themeSettings).accent), background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
      >
        <h2 className="line-clamp-3 text-xl font-semibold leading-snug [font-family:var(--form-display)] [overflow-wrap:anywhere]">{form.draftTitle}</h2>
        <span aria-hidden="true" className="h-1.5 w-10 rounded-full" style={{ background: 'var(--accent)' }} />
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2 text-[13px] leading-5">
          <p className="text-[#a9a9b4]">
            <span className={status.color}>{status.label}</span>
            {form.hasUnpublishedChanges && ', with unpublished changes'}
            <br />
            {count(form.responseCount, 'response')} from {count(form.viewCount, 'view')}
          </p>
          <button type="button" aria-label={`Duplicate ${form.draftTitle}`} title="Duplicate" disabled={isCloning} onClick={onClone} className={BUTTON_QUIET}>
            <Copy size={14} aria-hidden="true" />
          </button>
        </div>
        <ul className="-mx-2 mt-auto flex flex-wrap border-t border-[#26262c] pt-2">
          {LINKS.map(({ label, path }) => (
            <li key={label}>
              <Link href={base + path} aria-label={`${label}: ${form.draftTitle}`} className={BUTTON_QUIET}>{label}</Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}
