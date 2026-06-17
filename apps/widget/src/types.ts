export type WidgetMode = 'inline' | 'modal' | 'fullpage';
export type WidgetTheme = 'light' | 'dark' | 'auto';

export interface WidgetConfig {
  tenant: string;
  jobId?: string;
  jobSlug?: string;
  applicationId?: string;
  candidateId?: string;
  candidateEmail?: string;
  mode: WidgetMode;
  theme: WidgetTheme;
  fatappBase: string;
  geniBase: string;
  onComplete?: string;
}

export interface AssessmentCompleteDetail {
  tenant: string;
  jobId?: string;
  jobSlug?: string;
  applicationId?: string;
  result?: unknown;
}

declare global {
  interface Window {
    GeniTalentAssessment?: {
      scan: () => void;
      mount: (el: HTMLElement) => void;
    };
    [key: string]: unknown;
  }
}
