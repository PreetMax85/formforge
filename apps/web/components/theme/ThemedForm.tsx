'use client';

import { useRef, useState } from 'react';
import { normalizeThemeKey, parseThemeSettings } from '@repo/shared';
import { FormRenderer, type FormConfig } from '~/components/form/FormRenderer';
import ThemeStage, { type ThemeStageHandle } from './ThemeStage';

interface ThemedFormProps {
  formConfig: FormConfig;
  mode:       'preview' | 'live';
  /** Set when the form sits inside another page rather than being the page. */
  embedded?:  boolean;
  /** Animate even when the system asks for reduced motion. Never set it on a real form. */
  ignoreReducedMotion?: boolean;
  onProgress?: (progress: number) => void;
  onSubmitted?: () => void;
}

/** A form on its theme's stage, with the effect following the respondent. */
export default function ThemedForm({ formConfig, mode, embedded, ignoreReducedMotion, onProgress, onSubmitted }: ThemedFormProps) {
  const stageRef = useRef<ThemeStageHandle>(null);
  const [progress, setProgress] = useState(0);
  const theme = normalizeThemeKey(formConfig.theme);

  return (
    <ThemeStage
      ref={stageRef}
      theme={theme}
      settings={parseThemeSettings(formConfig.themeSettings)}
      progress={progress}
      ignoreReducedMotion={ignoreReducedMotion}
    >
      <FormRenderer
        formConfig={formConfig}
        mode={mode}
        embedded={embedded}
        ignoreReducedMotion={ignoreReducedMotion}
        onProgress={(next) => { setProgress(next); onProgress?.(next); }}
        onSubmitted={(from) => {
          stageRef.current?.playFinale(from);
          onSubmitted?.();
        }}
      />
    </ThemeStage>
  );
}
