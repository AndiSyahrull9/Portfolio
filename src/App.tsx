import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Mail, MessageCircle } from 'lucide-react';
import { NeuralCoreScene } from './components/NeuralCoreScene';
import { ProfileInfoGrid } from './components/ProfileInfoGrid';
import { SkillShowcase } from './components/SkillShowcase';
import {
  PROFILE_DATA,
  type SkillModeId,
  getSkillMode,
} from './utils/portfolioConfig';

interface ToastState {
  message: string;
  detail: string;
}

export default function App() {
  const [selectedMode, setSelectedMode] = useState<SkillModeId>('ai');
  const [hoveredMode, setHoveredMode] = useState<SkillModeId | null>(null);
  const [copiedKey, setCopiedKey] = useState<'email' | 'whatsapp' | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const activeMode: SkillModeId = hoveredMode ?? selectedMode;
  const activeConfig = getSkillMode(activeMode);

  // Sync CSS accent custom properties smoothly with active 3D mode
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent-primary', activeConfig.accentHex);
    root.style.setProperty('--accent-secondary', activeConfig.secondaryHex);
    root.style.setProperty('--accent-glow', `rgba(${activeConfig.accentRgb}, 0.28)`);
  }, [activeConfig]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = useCallback(
    async (key: 'email' | 'whatsapp', value: string, label: string) => {
      let copied = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(value);
          copied = true;
        }
      } catch {
        copied = false;
      }

      if (!copied) {
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        textarea.style.pointerEvents = 'none';
        document.body.appendChild(textarea);
        textarea.select();
        try {
          copied = document.execCommand('copy');
        } catch {
          copied = false;
        }
        document.body.removeChild(textarea);
      }

      setCopiedKey(key);
      setToast({
        message: 'Tersalin!',
        detail: `${label}: ${value}`,
      });

      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);

      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey(null);
      }, 2000);

      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2400);
    },
    []
  );

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip text-[#F8FAFC]"
      data-active-mode={activeMode}
    >
      {/* Full-screen interactive 3D WebGL Neural Core */}
      <NeuralCoreScene activeMode={activeMode} />

      {/* Main Content Layer */}
      <main className="relative z-10 flex min-h-screen flex-col justify-between">
        {/* Hero & Kartu Profil 3D */}
        <section
          aria-labelledby="hero-name"
          className="mx-auto flex w-full max-w-6xl flex-col justify-center px-5 pb-12 pt-16 sm:px-8 sm:pt-20 lg:min-h-[82vh] lg:py-20"
        >
          <div className="max-w-2xl">
            {/* Glowing Status Badge with Alive Indicator Dot */}
            <div
              className="cyber-glass-subtle inline-flex items-center gap-2.5 rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wider text-[#E2E8F0] transition-colors duration-300"
              style={{
                borderColor: `rgba(${activeConfig.accentRgb}, 0.38)`,
                boxShadow: `0 0 24px -8px rgba(${activeConfig.accentRgb}, 0.45)`,
              }}
            >
              <span
                aria-hidden="true"
                className="status-dot-alive h-2 w-2 rounded-full"
                style={{ backgroundColor: activeConfig.accentHex }}
              />
              <span>{PROFILE_DATA.focusLabel}</span>
            </div>

            {/* Shimmering Gradient Display Name */}
            <h1
              id="hero-name"
              className="font-display hero-shimmer-text mt-6 text-balance text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl"
            >
              {PROFILE_DATA.name}
            </h1>

            {/* Single concise introduction sentence */}
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
              {PROFILE_DATA.heroSummary}
            </p>

            {/* 2 Futuristic Action Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href={PROFILE_DATA.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cyber-focus group inline-flex items-center gap-2.5 rounded-xl px-6 py-3.5 text-sm font-semibold text-[#050816] transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${activeConfig.accentHex} 0%, #818CF8 100%)`,
                  boxShadow: `0 10px 30px -8px rgba(${activeConfig.accentRgb}, 0.6)`,
                }}
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Hubungi WhatsApp</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>

              <a
                href={PROFILE_DATA.mailtoUrl}
                className="cyber-glass-subtle cyber-focus inline-flex items-center gap-2.5 rounded-xl border border-white/15 px-6 py-3.5 text-sm font-semibold text-[#F8FAFC] transition-all duration-200 hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/[0.09] whitespace-nowrap shrink-0"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>Kirim Email</span>
              </a>
            </div>
          </div>

          {/* Kartu Data Diri 3D (compact 2x2 grid) */}
          <div className="mt-10 max-w-2xl lg:mt-12">
            <ProfileInfoGrid
              accentRgb={activeConfig.accentRgb}
              copiedKey={copiedKey}
              onCopy={handleCopy}
            />
          </div>
        </section>

        {/* Seksi Skill 3D (3 Kartu Sejajar) */}
        <SkillShowcase
          activeMode={activeMode}
          selectedMode={selectedMode}
          onHoverMode={setHoveredMode}
          onSelectMode={setSelectedMode}
        />

        {/* Footer Minimalis */}
        <footer className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-8 pt-6 sm:px-8">
          <div className="flex flex-col items-center justify-between gap-2 border-t border-white/[0.08] pt-6 text-xs text-[#94A3B8] sm:flex-row">
            <p className="font-medium text-[#CBD5E1]">{PROFILE_DATA.copyright}</p>
            <p className="text-center sm:text-right">{PROFILE_DATA.interactionHint}</p>
          </div>
        </footer>
      </main>

      {/* Copy Notification Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="copy-toast"
          className="toast-enter fixed bottom-6 left-1/2 z-50 flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#0B1120]/95 px-4 py-2.5 text-sm shadow-2xl"
          style={{
            boxShadow: `0 18px 40px -10px rgba(2, 6, 23, 0.9), 0 0 24px -8px rgba(${activeConfig.accentRgb}, 0.55)`,
          }}
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0"
            style={{ color: activeConfig.accentHex }}
            aria-hidden="true"
          />
          <span className="font-semibold text-[#F8FAFC]">{toast.message}</span>
          <span className="hidden text-xs text-[#94A3B8] sm:inline">
            {toast.detail}
          </span>
        </div>
      )}
    </div>
  );
}
