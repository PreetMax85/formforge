'use client';

import { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { DRAFT_TEXT_LIMITS, THEME_REGISTRY, type DraftContent, type DraftField } from '@repo/shared';
import ThemeStage, { type ThemeStageHandle } from '~/components/theme/ThemeStage';
import { BrushStroke, ThankYouMark } from '~/components/form/ThankYouScreen';
import { TEMPLATES, type QuestionType, type Template } from '~/lib/builder/questions';
import AutoText from './AutoText';
import QuestionBlock from './QuestionBlock';
import TypePicker from './TypePicker';

export interface CanvasHandle {
  /** Shows the thank-you card and runs the theme's finale over it. */
  playFinale(): void;
  /** Scrolls to a question and puts the cursor in its text. */
  focusQuestion(id: string): void;
  /** Goes to a missing title, or to the question types when there are none. */
  focusFormProblem(): void;
}

interface CanvasProps {
  content:        DraftContent;
  selectedId:     string | null;
  onSelect:       (id: string | null) => void;
  onContent:      (patch: Partial<DraftContent>) => void;
  onPatch:        (id: string, patch: Partial<DraftField>) => void;
  /** An option's text was changed from `before` to `after`. */
  onRenamed:      (id: string, before: string, after: string) => void;
  onMove:         (id: string, to: number) => void;
  onDelete:       (id: string) => void;
  /** Opens the add menu; the new question goes at `index`. */
  onAddAt:        (index: number) => void;
  onAdd:          (type: QuestionType) => void;
  onTemplate:     (template: Template) => void;
  ref?:           Ref<CanvasHandle>;
}

/** The form itself, in its theme, edited in place. */
export default function Canvas(props: CanvasProps) {
  const { content, selectedId, onSelect, onContent, onAddAt, ref } = props;
  const { fields, theme } = content;
  const style = THEME_REGISTRY[theme].thankYouStyle;
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<ThemeStageHandle>(null);
  const thanksRef = useRef<HTMLDivElement>(null);
  // Bumped to replay the thank-you animation.
  const [replay, setReplay] = useState(0);
  const resetTimer = useRef<number | undefined>(undefined);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  useImperativeHandle(ref, () => ({
    playFinale() {
      thanksRef.current?.scrollIntoView({ block: 'center' });
      setReplay((n) => n + 1);
      const box = thanksRef.current?.getBoundingClientRect();
      stageRef.current?.playFinale(box && { x: box.x + box.width / 2, y: box.y + box.height / 2 });
      window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => stageRef.current?.resetFinale(), 4500);
    },
    focusFormProblem() {
      const title = rootRef.current?.querySelector<HTMLTextAreaElement>('[aria-label="Form title"]');
      const target = title?.value.trim() ? rootRef.current?.querySelector<HTMLElement>('.ff-pick') : title;
      target?.scrollIntoView({ block: 'center' });
      target?.focus({ preventScroll: true });
    },
    focusQuestion(id) {
      const block = rootRef.current?.querySelector(`[data-question="${id}"]`);
      block?.scrollIntoView({ block: 'center' });
      block?.querySelector<HTMLTextAreaElement>('[data-label-input]')?.focus({ preventScroll: true });
    },
  }), []);

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const to = fields.findIndex((f) => f.id === over.id);
    if (to !== -1) props.onMove(String(active.id), to);
  }

  return (
    <div ref={rootRef} className="h-full">
      <ThemeStage ref={stageRef} theme={theme} settings={content.themeSettings} progress={0.5}>
        <div
          className="flex min-h-full flex-col items-center overflow-clip px-3 pb-28 pt-6 @min-[640px]:px-6 @min-[640px]:pt-10"
          onClick={(e) => { if (e.target === e.currentTarget) onSelect(null); }}
        >
          <div data-keep="column" className="ff-column w-full max-w-[600px]">
            <div data-keep="card" className="ff-block" onFocus={() => onSelect(null)} onClick={() => onSelect(null)}>
              <AutoText
                value={content.title}
                onChange={(title) => onContent({ title })}
                maxLength={DRAFT_TEXT_LIMITS.title}
                aria-label="Form title"
                // Typing straight away replaces the placeholder name.
                onFocus={(e) => { if (e.currentTarget.value === 'Untitled Form') e.currentTarget.select(); }}
                placeholder="Form title"
                className="ff-title"
              />
              <AutoText
                value={content.description ?? ''}
                onChange={(description) => onContent({ description: description || null })}
                maxLength={DRAFT_TEXT_LIMITS.description}
                aria-label="Form description"
                placeholder="Say what this form is for (optional)"
                className="ff-muted mt-2 text-sm"
              />
            </div>

            {fields.length === 0 ? (
              <div data-keep="card" className="ff-block mt-4">
                <h2 className="ff-question">Add your first question</h2>
                <p className="ff-muted mb-5 mt-1 text-sm">Pick a type, or start from a template. You can change everything afterwards.</p>
                <div className="flex flex-col">
                  <TypePicker onPick={props.onAdd} />
                  <div className="order-first mb-4 grid gap-2 @min-[640px]:order-none @min-[640px]:mb-0 @min-[640px]:mt-5 @min-[640px]:grid-cols-2">
                    {TEMPLATES.map((t) => (
                      <button key={t.id} type="button" onClick={() => props.onTemplate(t)} className="ff-pick border">
                        <span aria-hidden="true" className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: THEME_REGISTRY[t.theme].accents[0] }} />
                        <span>
                          <span className="block text-sm font-medium">{t.name} template</span>
                          <span className="ff-muted block text-xs leading-4">{t.description}. {THEME_REGISTRY[t.theme].label} theme.</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <DndContext id="builder" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={fields.map((f) => f.id)} strategy={verticalListSortingStrategy}>
                  <ol aria-label="Questions">
                    {fields.map((field, index) => (
                      <div key={field.id} role="presentation" className="contents">
                        <li role="presentation" className="ff-gap">
                          <button type="button" onClick={() => onAddAt(index)} aria-label={`Insert a question before question ${index + 1}`}>
                            <Plus size={14} aria-hidden="true" />
                          </button>
                        </li>
                        <QuestionBlock
                          field={field}
                          index={index}
                          count={fields.length}
                          selected={field.id === selectedId}
                          onSelect={() => onSelect(field.id)}
                          onPatch={(patch) => props.onPatch(field.id, patch)}
                          onRenamed={(before, after) => props.onRenamed(field.id, before, after)}
                          onMove={(to) => props.onMove(field.id, to)}
                          onDelete={() => props.onDelete(field.id)}
                        />
                      </div>
                    ))}
                  </ol>
                </SortableContext>
              </DndContext>
            )}

            {fields.length > 0 && (
              <button type="button" onClick={() => onAddAt(fields.length)} className="ff-button-quiet mt-4 w-full justify-center border-dashed">
                <Plus size={16} aria-hidden="true" /> Add question
                <kbd aria-hidden="true" className="ff-kbd hidden @min-[640px]:inline">/</kbd>
              </button>
            )}

            <div ref={thanksRef} data-keep="card" data-thanks={style} className="ff-block mt-10 flex flex-col items-center text-center" onFocus={() => onSelect(null)} onClick={() => onSelect(null)}>
              <p className="ff-muted mb-5 text-xs font-medium">Thank-you screen, shown after submitting</p>
              <div key={`${theme}-${replay}`} className="flex flex-col items-center">
                {style !== 'brush' && <ThankYouMark style={style} />}
              </div>
              <AutoText
                value={content.thankYouTitle ?? ''}
                onChange={(thankYouTitle) => onContent({ thankYouTitle })}
                maxLength={DRAFT_TEXT_LIMITS.thankYouTitle}
                aria-label="Thank-you title"
                placeholder="Thank you!"
                className="ff-thanks-title text-center"
              />
              {style === 'brush' && <BrushStroke key={replay} />}
              <AutoText
                value={content.thankYouMessage ?? ''}
                onChange={(thankYouMessage) => onContent({ thankYouMessage })}
                maxLength={DRAFT_TEXT_LIMITS.thankYouMessage}
                aria-label="Thank-you message"
                placeholder="Your response has been recorded."
                className="ff-muted mt-2 max-w-md text-center text-sm"
              />
            </div>
          </div>
        </div>
      </ThemeStage>
    </div>
  );
}
