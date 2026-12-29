'use client';

import { useRef, useState } from 'react';
import { normalizeThemeKey, parseThemeSettings } from '@repo/shared';
import { FormRenderer, type FormConfig } from '~/components/form/FormRenderer';
import ThemeStage, { type ThemeStageHandle } from './ThemeStage';

interface ThemedFormProps {
  formConfig: FormConfig;
  mode:       'preview' | 'live';
}

/** A form on its theme's stage, with the effect following the respondent. */
export default function ThemedForm({ formConfig, mode }: ThemedFormProps) {
  const stageRef = useRef<ThemeStageHandle>(null);
  const [progress, setProgress] = useState(0);
  const theme = normalizeThemeKey(formConfig.theme);

  return (
    <ThemeStage ref={stageRef} theme={theme} settings={parseThemeSettings(formConfig.themeSettings)} progress={progress}>
      <FormRenderer
        formConfig={formConfig}
        mode={mode}
        onProgress={setProgress}
        onSubmitted={(from) => stageRef.current?.playFinale(from)}
      />
    </ThemeStage>
  );
}
