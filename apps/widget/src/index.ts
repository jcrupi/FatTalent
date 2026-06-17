import type { AssessmentCompleteDetail, WidgetConfig } from './types';

const MOUNTED = 'data-geni-mounted';
const SELECTOR = '[data-geni="talent-assessment"]';

const DEFAULT_GENI_BASE = 'http://localhost:4100';
const DEFAULT_FATAPP_BASE = 'http://localhost:3000';

function readConfig(el: HTMLElement): WidgetConfig | null {
  const tenant = el.dataset.tenant;
  if (!tenant) {
    console.warn('[Geni] data-tenant is required on talent-assessment widget');
    return null;
  }

  const jobId = el.dataset.jobId;
  const jobSlug = el.dataset.jobSlug;
  if (!jobId && !jobSlug) {
    console.warn('[Geni] data-job-id or data-job-slug is required');
    return null;
  }

  return {
    tenant,
    jobId,
    jobSlug,
    applicationId: el.dataset.applicationId,
    candidateId: el.dataset.candidateId,
    candidateEmail: el.dataset.candidateEmail,
    mode: (el.dataset.mode as WidgetConfig['mode']) || 'inline',
    theme: (el.dataset.theme as WidgetConfig['theme']) || 'light',
    fatappBase: el.dataset.fatappBase || DEFAULT_FATAPP_BASE,
    geniBase: el.dataset.geniBase || DEFAULT_GENI_BASE,
    onComplete: el.dataset.onComplete,
  };
}

function buildWidgetUrl(config: WidgetConfig): string {
  const params = new URLSearchParams();
  params.set('tenant', config.tenant);
  if (config.jobId) params.set('jobId', config.jobId);
  if (config.jobSlug) params.set('jobSlug', config.jobSlug);
  if (config.applicationId) params.set('applicationId', config.applicationId);
  if (config.candidateEmail) params.set('candidateEmail', config.candidateEmail);
  params.set('fatappBase', config.fatappBase);
  if (config.theme) params.set('theme', config.theme);

  const base = config.geniBase.replace(/\/$/, '');
  return `${base}/widget?${params.toString()}`;
}

function injectStyles(): void {
  if (document.getElementById('geni-ta-styles')) return;

  const style = document.createElement('style');
  style.id = 'geni-ta-styles';
  style.textContent = `
    .geni-ta-root { font-family: system-ui, sans-serif; color: #1e293b; }
    .geni-ta-root--light { background: #fff; }
    .geni-ta-root--dark { background: #0f172a; color: #f8fafc; }
    .geni-ta-frame-wrap {
      border: 1px solid #e2e8f0;
      border-radius: 1.5rem;
      overflow: hidden;
      background: #fff;
      box-shadow: 0 10px 40px -10px rgb(124 58 237 / 0.15);
    }
    .geni-ta-frame { width: 100%; border: 0; display: block; background: #fff; }
    .geni-ta-launch {
      display: inline-flex; align-items: center; gap: 0.5rem;
      padding: 1rem 2rem; border-radius: 1.5rem; border: none; cursor: pointer;
      background: #7c3aed; color: #fff; font-size: 1.125rem; font-weight: 600;
      box-shadow: 0 10px 25px -5px rgb(124 58 237 / 0.35);
    }
    .geni-ta-launch:hover { background: #6d28d9; }
    .geni-ta-modal-backdrop {
      position: fixed; inset: 0; z-index: 99999;
      background: rgb(15 23 42 / 0.55); backdrop-filter: blur(4px);
      display: flex; align-items: center; justify-content: center; padding: 1rem;
    }
    .geni-ta-modal { width: min(980px, 100%); }
    .geni-ta-modal-bar {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 0.5rem; color: #fff; font-size: 0.875rem; padding: 0 0.5rem;
    }
    .geni-ta-close { background: none; border: none; color: inherit; cursor: pointer; }
    .geni-ta-hint { margin-top: 0.75rem; font-size: 0.75rem; color: #64748b; }
  `;
  document.head.appendChild(style);
}

function createIframe(config: WidgetConfig, height = '620px'): HTMLIFrameElement {
  const iframe = document.createElement('iframe');
  iframe.className = 'geni-ta-frame';
  iframe.title = 'Geni Assessment';
  iframe.src = buildWidgetUrl(config);
  iframe.style.height = height;
  iframe.allow = 'clipboard-write';
  return iframe;
}

function dispatchComplete(el: HTMLElement, config: WidgetConfig, detail: AssessmentCompleteDetail): void {
  el.dispatchEvent(
    new CustomEvent('geni-assessment-complete', { detail, bubbles: true })
  );

  if (config.onComplete && typeof window[config.onComplete] === 'function') {
    (window[config.onComplete] as (d: AssessmentCompleteDetail) => void)(detail);
  }
}

function wireMessageListener(el: HTMLElement, config: WidgetConfig, onSaved?: () => void): () => void {
  function onMessage(event: MessageEvent) {
    try {
      const geniOrigin = new URL(config.geniBase).origin;
      if (event.origin !== geniOrigin && !config.geniBase.includes('localhost')) return;
    } catch {
      return;
    }

    if (event.data?.type === 'geni-assessment-saved') {
      dispatchComplete(el, config, {
        tenant: config.tenant,
        jobId: config.jobId,
        jobSlug: config.jobSlug,
        applicationId: event.data.applicationId,
        result: event.data.result,
      });
      onSaved?.();
    }
  }

  window.addEventListener('message', onMessage);
  return () => window.removeEventListener('message', onMessage);
}

function mountInline(el: HTMLElement, config: WidgetConfig): void {
  const root = document.createElement('div');
  root.className = `geni-ta-root geni-ta-root--${config.theme === 'dark' ? 'dark' : 'light'}`;

  const wrap = document.createElement('div');
  wrap.className = 'geni-ta-frame-wrap';
  wrap.appendChild(createIframe(config));
  root.appendChild(wrap);

  const hint = document.createElement('div');
  hint.className = 'geni-ta-hint';
  hint.textContent = 'Powered by Geni • Results save back to your application automatically';
  root.appendChild(hint);

  el.appendChild(root);
  wireMessageListener(el, config);
}

function mountModal(el: HTMLElement, config: WidgetConfig): void {
  const root = document.createElement('div');
  root.className = `geni-ta-root geni-ta-root--${config.theme === 'dark' ? 'dark' : 'light'}`;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'geni-ta-launch';
  btn.textContent = 'Launch Geni Assessment →';

  btn.addEventListener('click', () => {
    const backdrop = document.createElement('div');
    backdrop.className = 'geni-ta-modal-backdrop';

    const modal = document.createElement('div');
    modal.className = 'geni-ta-modal';

    const bar = document.createElement('div');
    bar.className = 'geni-ta-modal-bar';
    bar.innerHTML = '<span>Geni Assessment</span>';
    const close = document.createElement('button');
    close.className = 'geni-ta-close';
    close.textContent = 'Close';
    close.addEventListener('click', () => backdrop.remove());
    bar.appendChild(close);

    const wrap = document.createElement('div');
    wrap.className = 'geni-ta-frame-wrap';
    wrap.appendChild(createIframe(config));

    modal.appendChild(bar);
    modal.appendChild(wrap);
    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);

    const cleanup = wireMessageListener(el, config, () => backdrop.remove());
    close.addEventListener('click', cleanup, { once: true });
  });

  root.appendChild(btn);
  el.appendChild(root);
}

function mountFullpage(el: HTMLElement, config: WidgetConfig): void {
  el.style.minHeight = '100vh';
  const root = document.createElement('div');
  root.className = `geni-ta-root geni-ta-root--${config.theme === 'dark' ? 'dark' : 'light'}`;
  root.style.minHeight = '100vh';

  const wrap = document.createElement('div');
  wrap.className = 'geni-ta-frame-wrap';
  wrap.style.minHeight = '100vh';
  const iframe = createIframe(config, '100vh');
  wrap.appendChild(iframe);
  root.appendChild(wrap);
  el.appendChild(root);
  wireMessageListener(el, config);
}

export function mount(el: HTMLElement): void {
  if (el.getAttribute(MOUNTED) === 'true') return;

  const config = readConfig(el);
  if (!config) return;

  injectStyles();
  el.setAttribute(MOUNTED, 'true');
  el.innerHTML = '';

  switch (config.mode) {
    case 'modal':
      mountModal(el, config);
      break;
    case 'fullpage':
      mountFullpage(el, config);
      break;
    case 'inline':
    default:
      mountInline(el, config);
      break;
  }
}

export function scan(): void {
  document.querySelectorAll<HTMLElement>(SELECTOR).forEach(mount);
}

function observe(): void {
  const observer = new MutationObserver(() => scan());
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

function boot(): void {
  scan();
  observe();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

window.GeniTalentAssessment = { scan, mount };
