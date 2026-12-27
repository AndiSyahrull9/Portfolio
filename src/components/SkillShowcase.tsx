import { Bot, BrainCircuit, Server } from 'lucide-react';
import {
  SKILL_MODES,
  type SkillModeConfig,
  type SkillModeId,
} from '../utils/portfolioConfig';
import { TiltGlassCard } from './TiltGlassCard';

interface SkillShowcaseProps {
  activeMode: SkillModeId;
  selectedMode: SkillModeId;
  onHoverMode: (id: SkillModeId | null) => void;
  onSelectMode: (id: SkillModeId) => void;
}

function renderSkillIcon(id: SkillModeId) {
  switch (id) {
    case 'ai':
      return <BrainCircuit className="h-6 w-6" aria-hidden="true" />;
    case 'it':
      return <Server className="h-6 w-6" aria-hidden="true" />;
    case 'agent':
      return <Bot className="h-6 w-6" aria-hidden="true" />;
  }
}

export function SkillShowcase({
  activeMode,
  selectedMode,
  onHoverMode,
  onSelectMode,
}: SkillShowcaseProps) {
  return (
    <section
      id="keahlian"
      aria-labelledby="keahlian-heading"
      className="relative z-10 mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-20"
    >
      <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="keahlian-heading"
            className="font-display text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl"
          >
            Keahlian Utama
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#94A3B8] sm:text-base">
            Arahkan kursor atau sentuh kartu untuk mengubah mode 3D
          </p>
        </div>

        <p
          className="inline-flex items-center rounded-lg border border-white/10 bg-[#050816]/75 px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#CBD5E1] transition-colors duration-300"
          data-testid="active-mode-caption"
        >
          Mode aktif:&nbsp;
          <span
            className="font-semibold"
            style={{
              color:
                SKILL_MODES.find((m) => m.id === activeMode)?.accentHex ??
                '#38BDF8',
            }}
          >
            {SKILL_MODES.find((m) => m.id === activeMode)?.title} —{' '}
            {SKILL_MODES.find((m) => m.id === activeMode)?.modeLabel}
          </span>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {SKILL_MODES.map((skill: SkillModeConfig, index: number) => {
          const isActive = activeMode === skill.id;
          const isSelected = selectedMode === skill.id;

          return (
            <div key={skill.id} className={skill.floatClass}>
              <TiltGlassCard
                asButton
                active={isActive}
                accentRgb={skill.accentRgb}
                maxTilt={11}
                onMouseEnter={() => onHoverMode(skill.id)}
                onMouseLeave={() => onHoverMode(null)}
                onFocus={() => onHoverMode(skill.id)}
                onClick={() => onSelectMode(skill.id)}
                ariaLabel={`Aktifkan mode 3D ${skill.title}: ${skill.modeLabel}`}
                ariaPressed={isSelected}
                testId={`skill-card-${skill.id}`}
                className="flex h-full min-h-[250px] w-full flex-col justify-between p-6 sm:p-7"
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-xl border transition-all duration-300"
                      style={{
                        borderColor: isActive
                          ? `rgba(${skill.accentRgb}, 0.55)`
                          : 'rgba(255, 255, 255, 0.1)',
                        backgroundColor: isActive
                          ? `rgba(${skill.accentRgb}, 0.18)`
                          : 'rgba(255, 255, 255, 0.04)',
                        color: isActive ? skill.accentHex : '#E2E8F0',
                        boxShadow: isActive
                          ? `0 0 22px -6px rgba(${skill.accentRgb}, 0.65)`
                          : 'none',
                      }}
                    >
                      {renderSkillIcon(skill.id)}
                    </div>

                    <span className="font-display text-sm font-medium text-[#64748B] tabular-nums">
                      0{index + 1}
                    </span>
                  </div>

                  <h3 className="font-display mt-6 text-2xl font-bold tracking-tight text-[#F8FAFC]">
                    {skill.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[#94A3B8]">
                    {skill.subtitle}
                  </p>

                  <p className="mt-4 text-sm leading-relaxed text-[#CBD5E1]">
                    {skill.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-4 text-xs">
                  <span
                    className="font-medium transition-colors duration-300"
                    style={{
                      color: isActive ? skill.accentHex : '#94A3B8',
                    }}
                  >
                    {skill.modeLabel}
                  </span>
                  <span
                    className="font-medium transition-opacity duration-300"
                    style={{
                      color: isActive ? '#F8FAFC' : '#64748B',
                    }}
                  >
                    {isActive ? 'Aktif' : 'Pilih'}
                  </span>
                </div>
              </TiltGlassCard>
            </div>
          );
        })}
      </div>
    </section>
  );
}
