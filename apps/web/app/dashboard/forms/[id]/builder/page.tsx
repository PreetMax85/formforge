'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { Palette, SlidersHorizontal, X } from 'lucide-react';
import { toast } from 'sonner';
import { MAX_DRAFT_FIELDS, findPublishProblems, type DraftContent, type DraftField } from '@repo/shared';

import { trpc } from '~/trpc/client';
import Canvas, { type CanvasHandle } from '~/components/builder/Canvas';
import { QuestionPanel, ThemePanel } from '~/components/builder/Inspector';
import PreviewOverlay from '~/components/builder/PreviewOverlay';
import PublishDialog, { type Visibility } from '~/components/builder/PublishDialog';
import TopBar from '~/components/builder/TopBar';
import TypePicker from '~/components/builder/TypePicker';
import { BUTTON, BUTTON_QUIET, MUTED } from '~/components/builder/ui';
import LoadingScreen from '~/components/shared/LoadingScreen';
import { useDelayedLoading } from '~/lib/hooks/useDelayedLoading';
import { useDraft } from '~/lib/draft/useDraft';
import {
  applyTemplate, createQuestion, insertQuestion, moveQuestion, removeQuestion,
  relinkRules, restoreQuestion, updateQuestion, type QuestionType,
} from '~/lib/builder/questions';

/** Below this width the inspector is a bottom sheet instead of a side panel. */
const WIDE = '(min-width: 1024px)';

function useIsWide(): boolean {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const query = window.matchMedia(WIDE);
    const update = () => setWide(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return wide;
}

/** True when a request failed because another tab changed the draft (HTTP 409). */
function isConflictError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null || !('data' in err)) return false;
  const data = (err as { data?: { httpStatus?: number; code?: string } | null }).data;
  return data?.httpStatus === 409 || data?.code === 'CONFLICT';
}

function Message({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-[#101013] px-6 text-center text-sm text-[#ededf0]">
      <p className={MUTED}>{children}</p>
      <div className="flex gap-2">
        {onRetry && <button type="button" onClick={onRetry} className={BUTTON}>Try again</button>}
        <Link href="/dashboard" className={BUTTON}>Back to forms</Link>
      </div>
    </div>
  );
}

/** The builder: the form itself, in its theme, edited in place. */
export default function BuilderPage() {
  const { id: formId } = useParams<{ id: string }>();

  // The draft holds everything the creator edits. The form query only supplies
  // the operational settings the preview and the publish dialog need.
  const utils = trpc.useUtils();
  const formQuery = trpc.forms.byId.useQuery({ id: formId });
  const form = formQuery.data?.data;
  const draft = useDraft(formId);
  const { setContent, content } = draft;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addAt, setAddAt] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const canvasRef = useRef<CanvasHandle>(null);
  // Where focus was before the add menu, to go back there if nothing is picked.
  const addOpener = useRef<HTMLElement | null>(null);
  const isWide = useIsWide();

  const fields = content?.fields ?? [];
  const selected = fields.find((f) => f.id === selectedId) ?? null;

  /* ── Editing ──────────────────────────────────────────────────── */
  const edit = (patch: Partial<DraftContent>) => setContent((c) => ({ ...c, ...patch }));
  const editFields = (recipe: (prev: DraftField[]) => DraftField[]) =>
    setContent((c) => ({ ...c, fields: recipe(c.fields) }));

  /** Scrolls to a question and focuses it, once it has rendered. */
  function reveal(id: string) {
    requestAnimationFrame(() => canvasRef.current?.focusQuestion(id));
  }

  function add(type: QuestionType, index = fields.length) {
    if (atLimit()) return;
    const question = createQuestion(type);
    editFields((prev) => insertQuestion(prev, question, index));
    setSelectedId(question.id);
    reveal(question.id);
  }

  function move(id: string, to: number) {
    editFields((prev) => moveQuestion(prev, id, to));
  }

  const fieldCount = useRef(0);
  fieldCount.current = fields.length;

  function atLimit(): boolean {
    // One more than the limit would make every later save fail.
    if (fieldCount.current < MAX_DRAFT_FIELDS) return false;
    toast.error(`This form has the maximum of ${MAX_DRAFT_FIELDS} questions.`);
    return true;
  }

  function remove(id: string) {
    const { removed } = removeQuestion(fields, id);
    if (!removed) return;
    editFields((prev) => removeQuestion(prev, id).fields);
    setSelectedId(null);
    setSheetOpen(false);
    toast(`Question ${removed.index + 1} deleted`, {
      action: { label: 'Undo', onClick: () => { if (!atLimit()) editFields((prev) => restoreQuestion(prev, removed)); } },
      duration: 8000,
    });
  }

  /* ── Keyboard ─────────────────────────────────────────────────── */
  const onKey = useRef<(e: KeyboardEvent) => void>(() => {});
  onKey.current = (e) => {
    // Dialogs (add menu, preview, publish, sheet) own the keyboard while open.
    if (e.defaultPrevented || document.querySelector('[role="dialog"]')) return;
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, select')) {
      if (e.key === 'Escape') target.blur();
      return;
    }
    if (e.metaKey || e.ctrlKey) return;
    // A focused control keeps its own keys: Backspace on a switch or arrows on
    // a button must not delete or move a question.
    const free = target === document.body || target.matches('[data-question-button]');
    if (!free && e.key !== '/' && e.key !== 'Escape') return;
    const index = fields.findIndex((f) => f.id === selectedId);
    if (e.key === '/') {
      e.preventDefault();
      setAddAt(index === -1 ? fields.length : index + 1);
    } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && fields.length > 0) {
      e.preventDefault();
      const step = e.key === 'ArrowUp' ? -1 : 1;
      if (e.altKey) {
        if (index !== -1) move(selectedId!, index + step);
        return;
      }
      const next = fields[index === -1 ? (step === 1 ? 0 : fields.length - 1) : Math.min(fields.length - 1, Math.max(0, index + step))]!;
      setSelectedId(next.id);
      const button = document.querySelector<HTMLElement>(`[data-question="${next.id}"] [data-question-button]`);
      button?.focus();
      button?.scrollIntoView({ block: 'center' });
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && index !== -1) {
      e.preventDefault();
      remove(selectedId!);
    } else if (e.key === 'Escape') {
      setSelectedId(null);
      (document.activeElement as HTMLElement | null)?.blur();
    }
  };
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey.current(e);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  /* ── Draft housekeeping ───────────────────────────────────────── */
  // Offer to restore edits a closed tab never got to save.
  useEffect(() => {
    if (!draft.restorable) return;
    toast('Restore changes that were not saved?', {
      description: 'They were kept in this tab when the page closed.',
      action: { label: 'Restore', onClick: draft.restore },
      cancel: { label: 'Discard', onClick: draft.dismissRestore },
      duration: Infinity,
    });
  }, [draft.restorable]); // eslint-disable-line react-hooks/exhaustive-deps

  // A failed reload must not replace a working editor: report it in a toast.
  const reloadError = content !== null ? draft.error : null;
  useEffect(() => {
    if (reloadError) toast.error(`Couldn't reload the latest version: ${reloadError}`);
  }, [reloadError]);

  function discard() {
    draft.discard().then(
      () => {
        setSelectedId(null);
        toast.success('Changes discarded.');
      },
      (err: unknown) => {
        if (isConflictError(err)) {
          // Another tab saved in between: what is on screen is out of date.
          toast.error('This form was changed in another tab. Loading the latest version.');
          draft.reload();
          return;
        }
        toast.error(err instanceof Error ? err.message : 'Discard failed.');
      },
    );
  }

  async function publish(visibility: Visibility): Promise<boolean> {
    try {
      if (!(await draft.publish(visibility))) {
        toast.error("Couldn't save your latest changes, so nothing was published.");
        return false;
      }
      void utils.forms.byId.invalidate({ id: formId });
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Publish failed.');
      return false;
    }
  }

  /* ── Loading, error, missing ──────────────────────────────────── */
  // Loading is checked first: a draft that is not there yet, without an error,
  // is still loading, not missing.
  const loading = formQuery.isLoading || draft.isLoading || (content === null && !draft.error);
  const showLoading = useDelayedLoading(loading);
  if (loading) {
    if (!showLoading) return null;
    return <LoadingScreen variant="fullscreen" />;
  }
  // Once a draft is showing, a failed reload is reported in a toast instead.
  const loadError = (content === null ? draft.error : null) ?? formQuery.error?.message ?? null;
  if (loadError) {
    return (
      <Message onRetry={() => { void formQuery.refetch(); draft.reload(); }}>{loadError}</Message>
    );
  }
  if (!form || !content) return <Message>Form not found.</Message>;

  const liveUrl = `${typeof window === 'undefined' ? '' : window.location.origin}/f/${draft.slug ?? form.slug}`;
  const isLive = draft.formStatus === 'published';

  const inspector = selected ? (
    <QuestionPanel
      field={selected}
      fields={fields}
      onPatch={(patch) => editFields((prev) => updateQuestion(prev, selected.id, patch))}
      onMove={(to) => move(selected.id, to)}
      onDelete={() => remove(selected.id)}
    />
  ) : (
    <ThemePanel
      content={content}
      onTheme={(theme) => edit({ theme, themeSettings: { effect: content.themeSettings.effect } })}
      onSettings={(themeSettings) => edit({ themeSettings })}
      onPlayFinale={() => {
        setSheetOpen(false);
        requestAnimationFrame(() => canvasRef.current?.playFinale());
      }}
    />
  );

  return (
    <div className="flex h-dvh flex-col bg-[#101013] text-[#ededf0]">
      <TopBar
        formId={formId}
        title={content.title}
        status={draft.status}
        statusMessage={draft.statusMessage}
        canDiscard={draft.hasBeenPublished && draft.hasUnpublishedChanges}
        liveUrl={isLive ? liveUrl : null}
        publishLabel={isLive ? 'Publish changes' : 'Publish'}
        onReload={draft.reload}
        unsavable={draft.status === 'offline' || draft.status === 'error' || draft.status === 'conflict'}
        onDiscard={discard}
        onPreview={() => setPreviewOpen(true)}
        onPublish={() => setPublishOpen(true)}
      />

      <div className="flex min-h-0 flex-1">
        <main className="min-w-0 flex-1">
          <Canvas
            ref={canvasRef}
            content={content}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onContent={edit}
            onPatch={(id, patch) => editFields((prev) => updateQuestion(prev, id, patch))}
            onRenamed={(id, before, after) => editFields((prev) => relinkRules(prev, id, before, after))}
            onMove={move}
            onDelete={remove}
            onAddAt={setAddAt}
            onAdd={(type) => add(type)}
            onTemplate={(template) => setContent((c) => applyTemplate(c, template))}
          />
        </main>
        {isWide && (
          <aside aria-label={selected ? 'Question settings' : 'Design'} className="w-80 shrink-0 overflow-y-auto border-l border-[#26262c] bg-[#151518]">
            {inspector}
          </aside>
        )}
      </div>

      {!isWide && (
        <Dialog.Root open={sheetOpen} onOpenChange={setSheetOpen}>
          <Dialog.Trigger className={`${BUTTON} fixed bottom-4 right-4 z-30 !h-11 !bg-[#1c1c22] shadow-lg`}>
            {selected ? <SlidersHorizontal size={15} aria-hidden="true" /> : <Palette size={15} aria-hidden="true" />}
            {selected ? 'Question settings' : 'Design'}
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
            <Dialog.Content aria-describedby={undefined} className="fixed inset-x-0 bottom-0 z-50 flex max-h-[75dvh] flex-col rounded-t-2xl border-t border-[#34343c] bg-[#151518] text-[#ededf0]">
              <div className="flex items-center justify-between border-b border-[#26262c] px-4 py-2">
                <Dialog.Title className="text-sm font-semibold">{selected ? 'Question settings' : 'Design'}</Dialog.Title>
                <Dialog.Close aria-label="Close" className={BUTTON_QUIET}><X size={16} aria-hidden="true" /></Dialog.Close>
              </div>
              <div className="overflow-y-auto">{inspector}</div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}

      {addAt !== null && (
        <Dialog.Root open onOpenChange={(open) => { if (!open) setAddAt(null); }}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
            <Dialog.Content
              aria-describedby={undefined}
              onOpenAutoFocus={() => { addOpener.current = document.activeElement as HTMLElement | null; }}
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                addOpener.current?.focus();
              }}
              className="ff-menu fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-32px)] w-[min(620px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[#34343c] bg-[#18181c] p-4 text-[#ededf0]"
            >
              <div className="mb-3 flex items-center justify-between">
                <Dialog.Title className="text-sm font-semibold">Add a question</Dialog.Title>
                <Dialog.Close aria-label="Close" className={BUTTON_QUIET}><X size={16} aria-hidden="true" /></Dialog.Close>
              </div>
              <TypePicker onPick={(type) => {
                // Focus goes to the new question, not back where it was.
                addOpener.current = null;
                setAddAt(null);
                add(type, addAt);
              }} />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}

      {previewOpen && (
        <PreviewOverlay
          onClose={() => setPreviewOpen(false)}
          formConfig={{
            id: form.id,
            slug: form.slug,
            showProgressBar: form.showProgressBar,
            requireEmail: form.requireEmail,
            allowAnonymous: form.allowAnonymous,
            title: content.title,
            description: content.description,
            theme: content.theme,
            themeSettings: content.themeSettings,
            thankYouTitle: content.thankYouTitle,
            thankYouMessage: content.thankYouMessage,
            fields: fields.map((f, order) => ({ ...f, formId, order, createdAt: '', updatedAt: '' })),
          }}
        />
      )}

      {publishOpen && (
        <PublishDialog
          problems={findPublishProblems(content)}
          liveUrl={liveUrl}
          isUpdate={isLive}
          initialVisibility={(isLive ? form.visibility : 'unlisted') as Visibility}
          isPublishing={draft.isPublishing}
          onPublish={publish}
          onClose={() => setPublishOpen(false)}
          onGoTo={(fieldId) => {
            setPublishOpen(false);
            setSelectedId(fieldId);
            // After the dialog has handed focus back.
            window.setTimeout(() => {
              if (fieldId) canvasRef.current?.focusQuestion(fieldId);
              else canvasRef.current?.focusFormProblem();
            }, 80);
          }}
        />
      )}
    </div>
  );
}
