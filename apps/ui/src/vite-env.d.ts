/// <reference types="vite/client" />

interface Window {
  GeniTalentAssessment?: {
    scan: () => void;
    mount: (el: HTMLElement) => void;
  };
}
