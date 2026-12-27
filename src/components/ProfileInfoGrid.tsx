import { Calendar, Check, Copy, GraduationCap, Mail, Phone } from 'lucide-react';
import { PROFILE_DATA } from '../utils/portfolioConfig';
import { TiltGlassCard } from './TiltGlassCard';

interface ProfileInfoGridProps {
  accentRgb: string;
  copiedKey: 'email' | 'whatsapp' | null;
  onCopy: (key: 'email' | 'whatsapp', value: string, label: string) => void;
}

export function ProfileInfoGrid({
  accentRgb,
  copiedKey,
  onCopy,
}: ProfileInfoGridProps) {
  return (
    <TiltGlassCard
      accentRgb={accentRgb}
      maxTilt={5}
      className="w-full p-2 sm:p-3"
      testId="profile-info-card"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2">
        {/* Tanggal Lahir */}
        <div className="flex items-start gap-3.5 border-b border-white/[0.08] p-4 sm:border-r">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]"
            style={{ color: `rgb(${accentRgb})` }}
          >
            <Calendar className="h-[18px] w-[18px]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-[#94A3B8]">
              Tanggal Lahir
            </p>
            <p className="mt-0.5 text-sm font-semibold text-[#F8FAFC] tabular-nums">
              {PROFILE_DATA.birthDate}
            </p>
          </div>
        </div>

        {/* Pendidikan */}
        <div className="flex items-start gap-3.5 border-b border-white/[0.08] p-4">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]"
            style={{ color: `rgb(${accentRgb})` }}
          >
            <GraduationCap className="h-[18px] w-[18px]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-[#94A3B8]">
              Pendidikan
            </p>
            <p className="mt-0.5 text-sm font-semibold leading-snug text-[#F8FAFC]">
              {PROFILE_DATA.education}
            </p>
          </div>
        </div>

        {/* Email with 1-click Copy */}
        <div className="flex items-start justify-between gap-2 border-b border-white/[0.08] p-4 sm:border-b-0 sm:border-r">
          <div className="flex min-w-0 items-start gap-3.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]"
              style={{ color: `rgb(${accentRgb})` }}
            >
              <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium tracking-wide text-[#94A3B8]">
                Email
              </p>
              <a
                href={PROFILE_DATA.mailtoUrl}
                className="mt-0.5 block break-all text-sm font-semibold text-[#F8FAFC] transition-colors hover:text-[#38BDF8]"
              >
                {PROFILE_DATA.email}
              </a>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onCopy('email', PROFILE_DATA.email, 'Email')}
            aria-label="Salin Email"
            title="Salin Email"
            className="cyber-focus flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] text-[#CBD5E1] transition-all duration-200 hover:border-white/30 hover:bg-white/[0.12] hover:text-white"
          >
            {copiedKey === 'email' ? (
              <Check className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* WhatsApp with 1-click Copy */}
        <div className="flex items-start justify-between gap-2 p-4">
          <div className="flex min-w-0 items-start gap-3.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]"
              style={{ color: `rgb(${accentRgb})` }}
            >
              <Phone className="h-[18px] w-[18px]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium tracking-wide text-[#94A3B8]">
                WhatsApp
              </p>
              <a
                href={PROFILE_DATA.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-0.5 block text-sm font-semibold text-[#F8FAFC] tabular-nums transition-colors hover:text-[#38BDF8]"
              >
                {PROFILE_DATA.whatsappDisplay}
              </a>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onCopy('whatsapp', PROFILE_DATA.whatsappDisplay, 'WhatsApp')
            }
            aria-label="Salin WhatsApp"
            title="Salin WhatsApp"
            className="cyber-focus flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] text-[#CBD5E1] transition-all duration-200 hover:border-white/30 hover:bg-white/[0.12] hover:text-white"
          >
            {copiedKey === 'whatsapp' ? (
              <Check className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </TiltGlassCard>
  );
}
