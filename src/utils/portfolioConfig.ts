export type SkillModeId = 'ai' | 'it' | 'agent';

export interface ProfileData {
  name: string;
  birthDate: string;
  education: string;
  educationShort: string;
  focusLabel: string;
  email: string;
  whatsappDisplay: string;
  whatsappUrl: string;
  mailtoUrl: string;
  heroSummary: string;
  copyright: string;
  interactionHint: string;
}

export interface SkillModeConfig {
  id: SkillModeId;
  title: string;
  subtitle: string;
  description: string;
  accentHex: string;
  secondaryHex: string;
  coreEmissiveHex: string;
  accentRgb: string;
  modeLabel: string;
  rotationSpeed: number;
  pulseSpeed: number;
  pulseAmplitude: number;
  coreScale: number;
  ringSpeeds: [number, number, number];
  orbitTiltOffset: [number, number, number];
  floatClass: 'float-a' | 'float-b' | 'float-c';
}

export interface CardRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TiltResult {
  rotateX: number;
  rotateY: number;
  glowX: number;
  glowY: number;
}

export interface ScrollOrbitState {
  targetY: number;
  scrollRotX: number;
  scrollRotY: number;
  progress: number;
}

export const PROFILE_DATA: ProfileData = {
  name: 'Andi Syahrul',
  birthDate: '27 September 2007',
  education: 'Mahasiswa Manajemen Bisnis, Universitas Pamulang (UNPAM) Serang',
  educationShort: 'Manajemen Bisnis · UNPAM Serang',
  focusLabel: 'AI • IT • AI Agent',
  email: 'ndiisyyhrull12@gmail.com',
  whatsappDisplay: '0895341761868',
  whatsappUrl: 'https://wa.me/62895341761868',
  mailtoUrl: 'mailto:ndiisyyhrull12@gmail.com',
  heroSummary:
    'Mahasiswa Manajemen Bisnis UNPAM Serang yang berfokus pada pengembangan AI, solusi IT, dan AI Agent.',
  copyright: '© 2026 Andi Syahrul',
  interactionHint:
    'Gerakkan kursor / sentuh layar untuk berinteraksi dengan ruang 3D',
};

export const SKILL_MODES: readonly SkillModeConfig[] = [
  {
    id: 'ai',
    title: 'AI',
    subtitle: 'Kecerdasan Buatan & Prompt Engineering',
    description:
      'Pemanfaatan teknologi kecerdasan buatan dan prompt engineering untuk produktivitas serta solusi digital modern.',
    accentHex: '#38BDF8',
    secondaryHex: '#6366F1',
    coreEmissiveHex: '#0EA5E9',
    accentRgb: '56, 189, 248',
    modeLabel: 'Biru Elektrik · Rotasi Dinamis',
    rotationSpeed: 1.0,
    pulseSpeed: 1.15,
    pulseAmplitude: 0.045,
    coreScale: 1.0,
    ringSpeeds: [0.36, -0.28, 0.22],
    orbitTiltOffset: [0, 0, 0],
    floatClass: 'float-a',
  },
  {
    id: 'it',
    title: 'IT',
    subtitle: 'Sistem Informasi & Operasional Digital',
    description:
      'Pengelolaan sistem teknologi informasi, pemecahan masalah teknis, dan efisiensi operasional digital.',
    accentHex: '#22D3EE',
    secondaryHex: '#0284C7',
    coreEmissiveHex: '#06B6D4',
    accentRgb: '34, 211, 238',
    modeLabel: 'Cyan Terang · Orbit Presisi',
    rotationSpeed: 0.72,
    pulseSpeed: 0.85,
    pulseAmplitude: 0.024,
    coreScale: 0.96,
    ringSpeeds: [0.58, -0.58, 0.42],
    orbitTiltOffset: [0.28, 0.16, -0.18],
    floatClass: 'float-b',
  },
  {
    id: 'agent',
    title: 'AI Agent',
    subtitle: 'Asisten Cerdas & Otomasi Alur Kerja',
    description:
      'Perancangan asisten AI cerdas dan otomasi alur kerja untuk membantu tugas bisnis lebih cepat.',
    accentHex: '#A855F7',
    secondaryHex: '#6366F1',
    coreEmissiveHex: '#9333EA',
    accentRgb: '168, 85, 247',
    modeLabel: 'Ungu Indigo · Denyut Cepat',
    rotationSpeed: 1.52,
    pulseSpeed: 2.35,
    pulseAmplitude: 0.075,
    coreScale: 1.08,
    ringSpeeds: [0.68, -0.52, 0.74],
    orbitTiltOffset: [-0.24, 0.34, 0.22],
    floatClass: 'float-c',
  },
] as const;

export function getSkillMode(id: SkillModeId): SkillModeConfig {
  return SKILL_MODES.find((mode) => mode.id === id) ?? SKILL_MODES[0];
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function dampValue(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  if (dt <= 0 || lambda <= 0) return current;
  const factor = 1 - Math.exp(-lambda * dt);
  return current + (target - current) * factor;
}

export function computeCardTilt(
  cursorX: number,
  cursorY: number,
  rect: CardRect,
  maxDeg = 10
): TiltResult {
  if (rect.width <= 0 || rect.height <= 0) {
    return { rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 };
  }

  const relX = clamp((cursorX - rect.left) / rect.width, 0, 1);
  const relY = clamp((cursorY - rect.top) / rect.height, 0, 1);

  const rotateY = (relX - 0.5) * 2 * maxDeg;
  const rotateX = (0.5 - relY) * 2 * maxDeg;

  return {
    rotateX: Number(rotateX.toFixed(3)),
    rotateY: Number(rotateY.toFixed(3)),
    glowX: Number((relX * 100).toFixed(2)),
    glowY: Number((relY * 100).toFixed(2)),
  };
}

export function hexToRgbNormalized(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [1, 1, 1];
  }
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

export function computeOrbitScrollOffset(
  scrollY: number,
  maxScroll: number
): ScrollOrbitState {
  const safeMax = Math.max(1, maxScroll);
  const progress = clamp(scrollY / safeMax, 0, 1);
  return {
    targetY: Number((0.25 - progress * 0.95).toFixed(4)),
    scrollRotX: Number((progress * 0.55).toFixed(4)),
    scrollRotY: Number((progress * 1.15).toFixed(4)),
    progress: Number(progress.toFixed(4)),
  };
}

export function buildWhatsappUrl(localPhone: string): string {
  const digits = localPhone.replace(/\D/g, '');
  if (!digits) return '';
  const international = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits.startsWith('62')
      ? digits
      : `62${digits}`;
  return `https://wa.me/${international}`;
}
