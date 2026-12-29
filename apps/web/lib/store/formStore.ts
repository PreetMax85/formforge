import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface FormStore {
  currentStep:      number;
  direction:        'forward' | 'backward';
  answers:          Record<string, string | string[]>;
  isSubmitting:     boolean;
  isSubmitted:      boolean;
  setAnswer:        (fieldId: string, value: string | string[]) => void;
  nextStep:         () => void;
  prevStep:         () => void;
  setCurrentStep:   (step: number) => void;
  setSubmitting:    (v: boolean) => void;
  setSubmitted:     () => void;
  reset:            () => void;
}

export function createFormStore(formSlug: string, mode: 'preview' | 'live' = 'live') {

  return create<FormStore>()(
    persist(
      (set) => ({
        currentStep:  0,
        direction:    'forward',
        answers:      {},
        isSubmitting: false,
        isSubmitted:  false,

        setAnswer:      (id, val) => set(s => ({ answers: { ...s.answers, [id]: val } })),
        nextStep:       ()        => set(s => ({ currentStep: s.currentStep + 1, direction: 'forward' })),
        prevStep:       ()        => set(s => ({ currentStep: Math.max(0, s.currentStep - 1), direction: 'backward' })),
        setCurrentStep: (step)    => set({ currentStep: step }),
        setSubmitting:  (v)       => set({ isSubmitting: v }),
        // Submitting ends when submitted; leaving it true left the next
        // response stuck on "Submitting..." after "Submit another response".
        setSubmitted:   ()        => set({ isSubmitted: true, isSubmitting: false }),
        reset:          ()        => set({ currentStep: 0, direction: 'forward', answers: {}, isSubmitting: false, isSubmitted: false }),
      }),
      {
        name:       `formforge-${mode === 'preview' ? 'preview' : 'response'}-${formSlug}`,
        storage:    createJSONStorage(() => sessionStorage),
        // A respondent's answers survive a reload. A preview always starts clean.
        partialize: (s) => ({ answers: mode === 'live' ? s.answers : {} }),
        skipHydration: mode === 'preview',
      }
    )
  );
}
