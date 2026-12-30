'use client';

import { use, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { trpc } from '~/trpc/client';
import Switch from '~/components/builder/Switch';
import { BUTTON_PRIMARY, INPUT } from '~/components/builder/ui';
import Panel from '~/components/dashboard/Panel';
import LoadingScreen from '~/components/shared/LoadingScreen';
import { fromLocalInput, toLocalInput } from '~/lib/dashboard/localTime';
import { useDelayedLoading } from '~/lib/hooks/useDelayedLoading';

interface FieldProps {
  id:       string;
  label:    string;
  hint:     string;
  error?:   string | null;
  children: ReactNode;
}

/** A labelled input. The input points at `${id}-hint` with aria-describedby. */
function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium">{label}</label>
      {children}
      <p id={`${id}-hint`} className={`mt-1.5 text-xs leading-5 ${error ? 'text-[#ff9b9b]' : 'text-[#a9a9b4]'}`}>{error ?? hint}</p>
    </div>
  );
}

const VISIBILITY = [
  { value: 'unlisted', label: 'Unlisted', hint: 'Only people with the link.' },
  { value: 'public',   label: 'Public',   hint: 'Also listed on the Explore page.' },
] as const;

export default function FormSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: formId } = use(params);

  const formQuery = trpc.forms.byId.useQuery({ id: formId });
  const form = formQuery.data?.data;

  /* Local form state */
  const [slug,            setSlug]            = useState('');
  const [visibility,      setVisibility]      = useState<'public' | 'unlisted'>('unlisted');
  const [showProgressBar, setShowProgressBar] = useState(true);
  const [notifyCreator,   setNotifyCreator]   = useState(true);
  const [maxResponses,    setMaxResponses]    = useState('');
  const [expiresAt,       setExpiresAt]       = useState('');
  const [isDirty,         setIsDirty]         = useState(false);

  /* Hydrate once, when the form has loaded. */
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    if (form && !hydrated) {
      setSlug((form.slug ?? '').toLowerCase());
      setVisibility((form.visibility as 'public' | 'unlisted') ?? 'unlisted');
      setShowProgressBar(form.showProgressBar ?? true);
      setNotifyCreator(form.notifyCreator ?? true);
      setMaxResponses(form.maxResponses != null ? String(form.maxResponses) : '');
      setExpiresAt(form.expiresAt ? toLocalInput(form.expiresAt) : '');
      setHydrated(true);
    }
  }, [form, hydrated]);

  /* Mark dirty on any change */
  function markDirty() { setIsDirty(true); }

  /* Update mutation */
  const utils = trpc.useUtils();
  const updateMutation = trpc.forms.update.useMutation({
    onSuccess: () => {
      setIsDirty(false);
      void utils.forms.byId.invalidate({ id: formId });
      void utils.forms.myForms.invalidate();
      toast.success('Settings saved.');
    },
    onError: (err) => toast.error(err.message),
  });

  const slugError = slug.length < 3 ? 'Use at least 3 characters.' : null;
  const limitError = maxResponses !== '' && !/^[1-9]\d{0,8}$/.test(maxResponses) ? 'Use a whole number, 1 or more.' : null;

  function handleSave(e: FormEvent) {
    e.preventDefault();
    if (updateMutation.isPending || slugError || limitError) return;
    updateMutation.mutate({
      id:           formId,
      slug,
      visibility,
      showProgressBar,
      notifyCreator,
      // Null, not undefined: an emptied field removes the limit.
      maxResponses: maxResponses ? Number(maxResponses) : null,
      expiresAt:    fromLocalInput(expiresAt),
    });
  }

  const showLoading = useDelayedLoading(formQuery.isLoading);

  if (formQuery.error) {
    return <p role="alert" className="p-6 text-sm text-[#ff9b9b]">Couldn’t load settings: {formQuery.error.message}</p>;
  }
  if (formQuery.isLoading) {
    return showLoading ? <LoadingScreen variant="inline" message="Loading settings…" /> : null;
  }
  if (!form) {
    return <p className="p-6 text-sm text-[#a9a9b4]">Form not found.</p>;
  }

  return (
    <form onSubmit={handleSave} noValidate className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold">Settings</h1>
      <p className="mb-6 mt-1 text-[13px] text-[#a9a9b4]">The title, questions, theme and thank-you screen are edited in the builder.</p>

      <div className="flex flex-col gap-4">
        <Panel title="Sharing">
          <div className="flex flex-col gap-5">
            <Field id="slug" label="Link" hint="Lowercase letters, numbers and hyphens. Changing it breaks links you have already shared." error={slugError}>
              <div className="flex items-center gap-1.5">
                <span aria-hidden="true" className="text-[13px] text-[#a9a9b4]">/f/</span>
                <input
                  id="slug"
                  className={INPUT}
                  value={slug}
                  maxLength={100}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="slug-hint"
                  aria-invalid={slugError !== null}
                  onChange={(e) => { setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')); markDirty(); }}
                />
              </div>
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-medium">Who can find it</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {VISIBILITY.map(({ value, label, hint }) => (
                  <label key={value} className="cursor-pointer rounded-lg border border-[#34343c] px-3 py-2.5 text-[13px] has-checked:border-[#9b9cff] has-checked:bg-[#22222a] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#9b9cff]">
                    <input type="radio" name="visibility" value={value} checked={visibility === value} onChange={() => { setVisibility(value); markDirty(); }} className="sr-only" />
                    <span className="block font-medium">{label}</span>
                    <span className="block text-xs leading-5 text-[#a9a9b4]">{hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </Panel>

        <Panel title="While it’s open">
          <div className="flex flex-col gap-3">
            <Switch label="Show a progress bar to respondents" checked={showProgressBar} onChange={(v) => { setShowProgressBar(v); markDirty(); }} />
            <Switch label="Email me when someone responds" checked={notifyCreator} onChange={(v) => { setNotifyCreator(v); markDirty(); }} />
          </div>
        </Panel>

        <Panel title="When to close it">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="max-responses" label="After this many responses" hint="Leave empty for no limit." error={limitError}>
              <input
                id="max-responses" type="number" min={1} step={1} inputMode="numeric" className={INPUT} value={maxResponses} placeholder="No limit"
                aria-describedby="max-responses-hint" aria-invalid={limitError !== null}
                onChange={(e) => { setMaxResponses(e.target.value); markDirty(); }}
              />
            </Field>
            <Field id="expires-at" label="At this date and time" hint="In your timezone. Leave empty to keep it open.">
              <input
                id="expires-at" type="datetime-local" className={`${INPUT} scheme-dark`} value={expiresAt} aria-describedby="expires-at-hint"
                onChange={(e) => { setExpiresAt(e.target.value); markDirty(); }}
              />
            </Field>
          </div>
        </Panel>
      </div>

      <div className="sticky bottom-0 mt-4 flex items-center justify-between gap-3 border-t border-[#26262c] bg-[#101013] py-3">
        <p role="status" className={`text-[13px] ${isDirty ? 'text-[#ffc46b]' : 'text-[#a9a9b4]'}`}>{isDirty ? 'Unsaved changes' : 'All changes saved'}</p>
        <button type="submit" disabled={!isDirty || updateMutation.isPending || slugError !== null || limitError !== null} className={BUTTON_PRIMARY}>
          {updateMutation.isPending ? 'Saving…' : 'Save settings'}
        </button>
      </div>
    </form>
  );
}
