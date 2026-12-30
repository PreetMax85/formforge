'use client';

/**
 * ARCHITECTURAL RULE: This is the ONLY form renderer in the codebase.
 * Always rendered inside a ThemeStage (see components/theme/ThemedForm).
 * mode='preview' never submits; mode='live' is the public form.
 * NEVER create a second renderer.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { trpc } from '~/trpc/client';
import { createFormStore } from '~/lib/store/formStore';
import { useVisitRecorder } from '~/lib/visit/useVisitRecorder';
import { THEME_REGISTRY, normalizeThemeKey, resolveVisibleFieldGraph } from '@repo/shared';
import { ProgressBar } from './ProgressBar';
import { FormField } from './FormField';
import { ThankYouScreen } from './ThankYouScreen';
import type { Field } from '~/lib/types/field';
import type { Field as SharedField } from '@repo/shared';

/* ── Types ────────────────────────────────────────────────────────── */
export interface FormConfig {
  id:              string;
  slug:            string;
  title:           string;
  description:     string | null;
  theme:           string;
  /** Raw `theme_settings`; NULL until a creator changes something. */
  themeSettings?:  unknown;
  showProgressBar: boolean;
  requireEmail:    boolean;
  allowAnonymous:  boolean;
  thankYouTitle:   string | null;
  thankYouMessage: string | null;
  fields:          Field[];
}

interface FormRendererProps {
  formConfig: FormConfig;
  mode:       'preview' | 'live';
  /**
   * Inside another page: headings start a level lower.
   */
  embedded?:    boolean;
  /** Animate the thank-you screen even when the system asks for reduced motion. */
  ignoreReducedMotion?: boolean;
  /** Share of the form that is done, from 0 to 1. */
  onProgress?:  (progress: number) => void;
  /** Called once on submit, with the Submit button's position in the viewport. */
  onSubmitted?: (from?: { x: number; y: number }) => void;
}

function isEmptyAnswer(answer: string | string[] | undefined): boolean {
  return answer === undefined || answer === '' || answer === 'false' || (Array.isArray(answer) && answer.length === 0);
}

/* ── Slide animation variants ─────────────────────────────────────── */
const slideVariants = {
  enter: (dir: 'forward' | 'backward') => ({
    x:       dir === 'forward' ? 24 : -24,
    opacity: 0,
  }),
  center: { x: 0, opacity: 1 },
  exit:   (dir: 'forward' | 'backward') => ({
    x:       dir === 'forward' ? -24 : 24,
    opacity: 0,
  }),
};

/**
 * Shared form renderer.
 * One question at a time, with framer-motion slide transitions.
 */
export function FormRenderer({ formConfig, mode, embedded = false, ignoreReducedMotion, onProgress, onSubmitted }: FormRendererProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const Title = embedded ? 'h2' : 'h1';
  const Question = embedded ? 'h3' : 'h2';
  // useMemo: store created ONCE per slug+mode — never recreated on re-render
  const useFormStore = useMemo(
    () => createFormStore(formConfig.slug, mode),
    [formConfig.slug, mode]
  );
  const {
    currentStep,
    direction,
    answers,
    isSubmitting,
    isSubmitted,
    setAnswer,
    nextStep,
    prevStep,
    setCurrentStep,
    setSubmitting,
    setSubmitted,
    reset,
  } = useFormStore();

  const [fieldError, setFieldError] = useState<string | null>(null);
  const [respondentEmail, setRespondentEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);

  const submitRef = useRef<HTMLButtonElement>(null);

  /* Honeypot ref — bots fill this hidden input; humans never see it. */
  const hpRef = useRef<HTMLInputElement>(null);

  /* ── Enter key advances to next step ──────────────────────────── */
  const handleNextRef = useRef<() => void>(() => {});

  /* Visible fields respects conditional logic — memoized to avoid O(n) per keystroke */
  const visibleFields = useMemo(
    () => resolveVisibleFieldGraph(formConfig.fields as unknown as SharedField[], answers) as unknown as Field[],
    [formConfig.fields, answers],
  );
  const totalSteps   = visibleFields.length;
  const clampedStep  = Math.min(currentStep, Math.max(0, totalSteps - 1));
  const currentField = visibleFields[clampedStep] ?? null;
  const isLastStep   = clampedStep === totalSteps - 1;
  const progress     = useMemo(() => {
    if (isSubmitted) return 1;
    if (!visibleFields.length) return 0;
    const answered = visibleFields.filter((f) => !isEmptyAnswer(answers[f.id])).length;
    return Math.max(clampedStep, answered) / visibleFields.length;
  }, [isSubmitted, visibleFields, answers, clampedStep]);

  // Previews and demos are never recorded.
  const recording = useVisitRecorder(formConfig.slug, mode === 'live', currentField?.id ?? null, isSubmitted);

  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;
  useEffect(() => {
    onProgressRef.current?.(progress);
  }, [progress]);

  function finish() {
    const box = submitRef.current?.getBoundingClientRect();
    setSubmitted();
    onSubmitted?.(box && { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  }

  /* Clamp currentStep in the store when conditional logic shrinks visible fields */
  useEffect(() => {
    if (currentStep !== clampedStep) {
      setCurrentStep(clampedStep);
    }
  }, [currentStep, clampedStep, setCurrentStep]);

  /* Submit mutation — always called (hooks can't be conditional) */
  const submitMutation = trpc.responses.submit.useMutation({
    onSuccess: () => {
      finish();
    },
    onError: (err) => {
      setFieldError(err.message);
      setSubmitting(false);
    },
  });

  /* ── Validation ─────────────────────────────────────────────── */
  function validateCurrentField(): boolean {
    if (!currentField) return true;
    const answer = answers[currentField.id];

    if (currentField.required && isEmptyAnswer(answer)) {
      setFieldError('This field is required.');
      return false;
    }

    if (currentField.type === 'email' && answer && typeof answer === 'string') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answer)) {
        setFieldError('Please enter a valid email address.');
        return false;
      }
    }

    if (currentField.type === 'number' && answer && typeof answer === 'string' && answer !== '') {
      if (isNaN(Number(answer))) {
        setFieldError('Please enter a valid number.');
        return false;
      }
    }

    setFieldError(null);
    return true;
  }

  /* ── Navigation ─────────────────────────────────────────────── */
  function handleNext() {
    // Read the store directly, not this render's snapshot: two quick Enter
    // presses can both run before React re-renders with isSubmitting=true.
    const { isSubmitting: submitting, isSubmitted: submitted } = useFormStore.getState();
    if (submitting || submitted) return;
    if (!validateCurrentField()) return;
    if (isLastStep) {
      handleSubmit();
    } else {
      nextStep();
    }
  }

  function handlePrev() {
    setFieldError(null);
    prevStep();
  }

  /* Keep ref in sync so the keydown listener always calls latest handleNext */
  handleNextRef.current = handleNext;

  // This listener stays mounted while the thank-you screen shows, so
  // handleNext itself must refuse to run once the form is submitted.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Enter') return;
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      // Leave Enter alone where it already means something: new lines,
      // pressing a button or link, opening a select.
      if (tag === 'textarea' || tag === 'button' || tag === 'a' || tag === 'select') return;
      // Enter elsewhere on the page (a theme switch, a link) is not ours.
      if (e.target !== document.body && !rootRef.current?.contains(e.target as Node)) return;
      e.preventDefault();
      handleNextRef.current();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ── Submit ──────────────────────────────────────────────────── */
  function handleSubmit() {
    if (mode === 'preview') {
      // Preview mode: run full validation then show preview banner
      let hasError = false;
      for (const f of visibleFields) {
        if (f.required && isEmptyAnswer(answers[f.id])) {
          setFieldError(`"${f.label}" is required.`);
          hasError = true;
          break;
        }
      }
      if (!hasError) finish();
      return;
    }

    // Require email check
    if (formConfig.requireEmail && !respondentEmail) {
      setEmailError('Email is required to submit this form.');
      return;
    }
    if (respondentEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(respondentEmail)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailError(null);

    // Collect answers into AnswerSchema format — only visible fields
    const visibleIds = new Set(visibleFields.map(f => f.id));
    const answersArr = Object.entries(answers)
      .filter(([fieldId]) => visibleIds.has(fieldId))
      .map(([fieldId, value]) => ({ fieldId, value }));

    if (answersArr.length === 0) {
      setFieldError('Please answer at least one question.');
      return;
    }

    setSubmitting(true);
    submitMutation.mutate({
      formSlug:        formConfig.slug,
      answers:         answersArr,
      respondentEmail: respondentEmail || undefined,
      sendEmailCopy:   !!respondentEmail,
      _hp:             hpRef.current?.value ?? '',
    });
  }

  /* ── Thank you screen ────────────────────────────────────────── */
  if (isSubmitted) {
    return (
      <ThankYouScreen
        style={THEME_REGISTRY[normalizeThemeKey(formConfig.theme)].thankYouStyle}
        title={formConfig.thankYouTitle ?? 'Thank you!'}
        message={formConfig.thankYouMessage ?? 'Your response has been recorded.'}
        resetLabel={mode === 'live' ? 'Submit another response' : 'Start again'}
        headingLevel={embedded ? 2 : 1}
        ignoreReducedMotion={ignoreReducedMotion}
        onReset={() => {
          reset();
          setRespondentEmail('');
        }}
      />
    );
  }

  /* ── Empty form ──────────────────────────────────────────────── */
  if (totalSteps === 0) {
    return (
      <div className="flex min-h-full items-center justify-center text-sm" style={{ color: 'var(--text-secondary)' }}>
        This form has no questions yet.
      </div>
    );
  }

  /* ── Main render ─────────────────────────────────────────────── */
  const labelId = currentField ? `question-${currentField.id}` : '';

  return (
    <div ref={rootRef} className="flex min-h-full flex-col items-center overflow-clip px-4 pb-8 pt-6 @min-[640px]:px-6 @min-[640px]:pb-12 @min-[640px]:pt-[13vh]">
      {/* Honeypot anti-spam field — read via hpRef in handleSubmit. */}
      <input
        ref={hpRef}
        name="_hp"
        tabIndex={-1}
        autoComplete="off"
        defaultValue=""
        aria-hidden="true"
        style={{ display: 'none', position: 'absolute' }}
      />

      <div data-keep="column" className="ff-column flex w-full max-w-[560px] flex-col gap-3 @min-[640px]:gap-10">
        <header data-keep="card" className="ff-surface">
          <Title className="ff-title">{formConfig.title}</Title>
          {formConfig.description && (
            <p className="mt-2 text-sm leading-6" style={{ color: 'var(--text-secondary)' }}>{formConfig.description}</p>
          )}
          {formConfig.showProgressBar && (
            <ProgressBar progress={progress} label={`Question ${clampedStep + 1} of ${totalSteps}`} />
          )}
        </header>

        <div data-keep="card" className="ff-surface">
          <p className="mb-4 text-xs tabular-nums" style={{ color: 'var(--text-accent)' }}>
            {clampedStep + 1} of {totalSteps}
          </p>

          <AnimatePresence mode="wait" custom={direction}>
            {currentField && (
              <motion.div
                key={currentField.id}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
              >
                <Question id={labelId} className="ff-question">
                  {currentField.label}
                  {currentField.required && (
                    <span aria-hidden="true" className="ml-1" style={{ color: 'var(--danger)' }}>*</span>
                  )}
                </Question>
                {currentField.description && (
                  <p className="mt-2 text-sm leading-6" style={{ color: 'var(--text-secondary)' }}>{currentField.description}</p>
                )}

                <div className="mt-5">
                  <FormField
                    field={currentField}
                    labelledBy={labelId}
                    value={answers[currentField.id] ?? (currentField.type === 'multi_select' ? [] : '')}
                    onChange={(val) => {
                      setAnswer(currentField.id, val);
                      setFieldError(null);
                    }}
                    error={fieldError ?? undefined}
                  />
                </div>

                {isLastStep && formConfig.requireEmail && (
                  <div className="mt-7">
                    <label htmlFor="respondent-email" className="mb-2 block text-sm" style={{ color: 'var(--text-secondary)' }}>
                      Your email <span aria-hidden="true" style={{ color: 'var(--danger)' }}>*</span>
                    </label>
                    <input
                      id="respondent-email"
                      type="email"
                      autoComplete="email"
                      value={respondentEmail}
                      onChange={(e) => {
                        setRespondentEmail(e.target.value);
                        setEmailError(null);
                      }}
                      placeholder="you@example.com"
                      className="ff-input"
                      aria-invalid={emailError ? true : undefined}
                    />
                    {emailError && <p role="alert" className="ff-error">{emailError}</p>}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-8 flex items-center gap-3">
            {clampedStep > 0 && (
              <button type="button" onClick={handlePrev} className="ff-button-quiet">
                <ChevronLeft size={16} aria-hidden="true" />
                Back
              </button>
            )}
            <button
              type="button"
              ref={submitRef}
              onClick={handleNext}
              disabled={isSubmitting}
              className="ff-button ml-auto"
            >
              {isSubmitting ? 'Submitting...' : isLastStep ? 'Submit' : (
                <>
                  Next
                  <ChevronRight size={16} aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>

        {recording && (
          <p className="text-center text-xs" style={{ color: 'var(--placeholder)' }}>
            Time per question is counted anonymously. Answers are saved only when you submit.
          </p>
        )}
      </div>
    </div>
  );
}
