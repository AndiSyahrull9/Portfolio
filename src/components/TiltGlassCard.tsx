import { useRef, useState, type ReactNode, type MouseEvent } from 'react';
import { computeCardTilt } from '../utils/portfolioConfig';

interface TiltGlassCardProps {
  children: ReactNode;
  accentRgb?: string;
  maxTilt?: number;
  className?: string;
  active?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onFocus?: () => void;
  onClick?: () => void;
  asButton?: boolean;
  ariaLabel?: string;
  ariaPressed?: boolean;
  testId?: string;
}

export function TiltGlassCard({
  children,
  accentRgb = '56, 189, 248',
  maxTilt = 9,
  className = '',
  active = false,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onClick,
  asButton = false,
  ariaLabel,
  ariaPressed,
  testId,
}: TiltGlassCardProps) {
  const cardRef = useRef<HTMLDivElement | HTMLButtonElement | null>(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMove = (e: MouseEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setTilt(computeCardTilt(e.clientX, e.clientY, rect, maxTilt));
  };

  const handleEnter = () => {
    setIsHovered(true);
    onMouseEnter?.();
  };

  const handleLeave = () => {
    setIsHovered(false);
    setTilt({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });
    onMouseLeave?.();
  };

  const borderColor = active
    ? `rgba(${accentRgb}, 0.62)`
    : isHovered
      ? `rgba(${accentRgb}, 0.42)`
      : 'rgba(148, 163, 184, 0.16)';

  const outerShadow = active
    ? `0 24px 60px -18px rgba(2, 6, 23, 0.9), 0 0 32px -10px rgba(${accentRgb}, 0.4)`
    : isHovered
      ? `0 26px 64px -16px rgba(2, 6, 23, 0.92), 0 0 26px -12px rgba(${accentRgb}, 0.28)`
      : '0 22px 52px -18px rgba(2, 6, 23, 0.82)';

  const sharedStyle = {
    transform: `perspective(1100px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
    transformStyle: 'preserve-3d' as const,
    borderColor,
    boxShadow: outerShadow,
    transition: isHovered
      ? 'transform 120ms cubic-bezier(0.2, 0.8, 0.2, 1), border-color 260ms ease, box-shadow 260ms ease'
      : 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1), border-color 320ms ease, box-shadow 320ms ease',
  };

  const innerContent = (
    <>
      {/* Cursor-following radial spotlight sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: isHovered || active ? 1 : 0,
          background: `radial-gradient(340px circle at ${tilt.glowX}% ${tilt.glowY}%, rgba(${accentRgb}, ${
            isHovered ? 0.2 : 0.1
          }), transparent 62%)`,
        }}
      />

      {/* Top gradient rim specular edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 h-px transition-opacity duration-300"
        style={{
          opacity: active || isHovered ? 0.95 : 0.45,
          background: `linear-gradient(90deg, transparent, rgba(${accentRgb}, 0.85), transparent)`,
        }}
      />

      {/* 3D elevated card children */}
      <div
        className="relative z-10 h-full w-full"
        style={{
          transform: 'translateZ(26px)',
          transformStyle: 'preserve-3d',
        }}
      >
        {children}
      </div>
    </>
  );

  const sharedClassName = `cyber-glass cyber-focus relative overflow-hidden rounded-2xl border ${className}`;

  if (asButton) {
    return (
      <button
        ref={cardRef as React.RefObject<HTMLButtonElement>}
        type="button"
        onClick={onClick}
        onMouseMove={handleMove}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onFocus={onFocus}
        aria-label={ariaLabel}
        aria-pressed={ariaPressed}
        data-testid={testId}
        style={sharedStyle}
        className={`${sharedClassName} text-left cursor-pointer`}
      >
        {innerContent}
      </button>
    );
  }

  return (
    <div
      ref={cardRef as React.RefObject<HTMLDivElement>}
      onMouseMove={handleMove}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      data-testid={testId}
      style={sharedStyle}
      className={sharedClassName}
    >
      {innerContent}
    </div>
  );
}
