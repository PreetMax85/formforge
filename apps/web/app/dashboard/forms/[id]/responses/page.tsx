'use client';

import { use, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ChevronDown, Download, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { trpc } from '~/trpc/client';
import { BUTTON, BUTTON_QUIET } from '~/components/builder/ui';
import LoadingScreen from '~/components/shared/LoadingScreen';
import { formatAnswer, responsesToCsv, type CsvResponse } from '~/lib/dashboard/responsesCsv';
import { useDelayedLoading } from '~/lib/hooks/useDelayedLoading';

const formatDate = (iso: string | Date) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

interface ResponseRowProps {
  response:   CsvResponse;
  isDeleting: boolean;
  onDelete:   () => void;
}

function ResponseRow({ response, isDeleting, onDelete }: ResponseRowProps) {
  const [expanded, setExpanded] = useState(false);
  const { answers, respondentName, respondentEmail } = response;
  const when = formatDate(response.createdAt);

  return (
    <li className={`rounded-xl border border-[#26262c] bg-[#17171a] ${isDeleting ? 'opacity-50' : ''}`}>
      <div className="flex items-center gap-1 pr-2">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((e) => !e)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#9b9cff]"
        >
          <ChevronDown size={16} aria-hidden="true" className={`shrink-0 text-[#a9a9b4] transition-transform motion-reduce:transition-none ${expanded ? '' : '-rotate-90'}`} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{respondentName || respondentEmail || (answers[0] ? formatAnswer(answers[0].value) : 'No answers')}</span>
            <span className="block text-xs leading-5 text-[#a9a9b4]">{when}, {answers.length} {answers.length === 1 ? 'answer' : 'answers'}</span>
          </span>
        </button>
        <button type="button" aria-label={`Delete response from ${when}`} title="Delete" disabled={isDeleting} onClick={onDelete} className={BUTTON_QUIET}>
          <Trash2 size={14} aria-hidden="true" />
        </button>
      </div>
      {expanded && (
        <dl className="flex flex-col gap-4 border-t border-[#26262c] px-4 py-4 sm:pl-11">
          {respondentEmail && respondentName && (
            <div><dt className="text-xs text-[#a9a9b4]">Email</dt><dd className="mt-0.5 text-sm [overflow-wrap:anywhere]">{respondentEmail}</dd></div>
          )}
          {answers.map((a) => (
            <div key={a.fieldId}>
              <dt className="text-xs text-[#a9a9b4]">{a.fieldLabel || 'Untitled question'}</dt>
              <dd className="mt-0.5 whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">{formatAnswer(a.value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  );
}

function DeleteDialog({ isDeleting, onConfirm, onCancel }: { isDeleting: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onCancel(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70" />
        <Dialog.Content role="alertdialog" className="fixed left-1/2 top-1/2 z-50 w-[min(380px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#34343c] bg-[#18181c] p-5 text-[#ededf0]">
          <Dialog.Title className="text-base font-semibold">Delete this response?</Dialog.Title>
          <Dialog.Description className="mt-1.5 text-[13px] leading-5 text-[#a9a9b4]">The response and all its answers will be gone for good.</Dialog.Description>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={onCancel} className={BUTTON}>Keep it</button>
            <button type="button" disabled={isDeleting} onClick={onConfirm} className={`${BUTTON} border-transparent bg-[#c93c3c] text-white hover:bg-[#b53232]`}>Delete response</button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function ResponsesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: formId } = use(params);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const utils = trpc.useUtils();
  const formQuery = trpc.forms.byId.useQuery({ id: formId });
  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage } = trpc.responses.list.useInfiniteQuery(
    { formId, limit: 50 },
    { getNextPageParam: (lastPage) => lastPage.data.nextCursor ?? undefined },
  );
  const deleteMutation = trpc.responses.delete.useMutation({
    onSuccess: () => {
      toast.success('Response deleted');
      void utils.responses.list.invalidate({ formId });
      void utils.forms.byId.invalidate({ id: formId });
      void utils.analytics.invalidate();
    },
    onError: (err) => toast.error(err.message),
    onSettled: () => setPendingDeleteId(null),
  });
  const showLoading = useDelayedLoading(isLoading);

  if (error) {
    return <p role="alert" className="p-6 text-sm text-[#ff9b9b]">Couldn’t load responses: {error.message}</p>;
  }
  if (isLoading) {
    return showLoading ? <LoadingScreen variant="inline" message="Loading responses…" /> : null;
  }

  const form = formQuery.data?.data;
  const questions = [...(form?.fields ?? [])].sort((a, b) => a.order - b.order);
  const position = new Map(questions.map((q, i) => [q.id, i]));
  // Answers arrive in no particular order; removed questions go last.
  const responses = (data?.pages.flatMap((p) => p.data.items) ?? []).map((r) => ({
    ...r,
    answers: [...r.answers].sort((a, b) => (position.get(a.fieldId) ?? Infinity) - (position.get(b.fieldId) ?? Infinity) || 0),
  }));
  const total = Math.max(form?.responseCount ?? 0, responses.length);

  /** Fetches every response, not just the ones on screen. */
  async function exportCsv() {
    setExporting(true);
    try {
      const all: CsvResponse[] = [];
      let cursor: string | undefined;
      do {
        const page = await utils.client.responses.list.query({ formId, limit: 100, cursor });
        all.push(...page.data.items);
        cursor = page.data.nextCursor ?? undefined;
      } while (cursor);

      const url = URL.createObjectURL(new Blob([responsesToCsv(questions, all)], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${form?.slug ?? 'form'}-responses.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(`Couldn’t export: ${err instanceof Error ? err.message : 'please try again'}`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold">
          {total === 0 ? 'No responses yet' : `${total.toLocaleString()} ${total === 1 ? 'response' : 'responses'}`}
        </h1>
        {total > 0 && (
          <button type="button" onClick={() => void exportCsv()} disabled={exporting || !form} className={BUTTON}>
            {exporting ? <Loader2 size={14} aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> : <Download size={14} aria-hidden="true" />}
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        )}
      </header>

      {responses.length === 0 ? (
        <p className="text-sm text-[#a9a9b4]">Share your published form. Each response will show up here.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {responses.map((r) => (
            <ResponseRow
              key={r.id}
              response={r}
              isDeleting={deleteMutation.isPending && deleteMutation.variables.id === r.id}
              onDelete={() => setPendingDeleteId(r.id)}
            />
          ))}
        </ul>
      )}

      {hasNextPage && (
        <div className="mt-6 flex items-center justify-center gap-3 text-[13px] text-[#a9a9b4]">
          Showing {responses.length} of {total.toLocaleString()}
          <button type="button" onClick={() => void fetchNextPage()} disabled={isFetchingNextPage} className={BUTTON}>
            {isFetchingNextPage ? 'Loading…' : 'Show more'}
          </button>
        </div>
      )}

      {pendingDeleteId && (
        <DeleteDialog
          isDeleting={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate({ id: pendingDeleteId })}
          onCancel={() => setPendingDeleteId(null)}
        />
      )}
    </div>
  );
}
