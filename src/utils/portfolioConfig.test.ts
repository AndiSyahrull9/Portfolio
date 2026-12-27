import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROFILE_DATA,
  SKILL_MODES,
  buildWhatsappUrl,
  computeCardTilt,
  computeOrbitScrollOffset,
  dampValue,
  getSkillMode,
  hexToRgbNormalized,
} from './portfolioConfig';

test('profile data matches exact Indonesian portfolio requirements', () => {
  assert.equal(PROFILE_DATA.name, 'Andi Syahrul');
  assert.equal(PROFILE_DATA.birthDate, '27 September 2007');
  assert.equal(
    PROFILE_DATA.education,
    'Mahasiswa Manajemen Bisnis, Universitas Pamulang (UNPAM) Serang'
  );
  assert.equal(PROFILE_DATA.email, 'ndiisyyhrull12@gmail.com');
  assert.equal(PROFILE_DATA.whatsappDisplay, '0895341761868');
  assert.equal(PROFILE_DATA.whatsappUrl, 'https://wa.me/62895341761868');
  assert.equal(PROFILE_DATA.mailtoUrl, 'mailto:ndiisyyhrull12@gmail.com');
  assert.equal(PROFILE_DATA.copyright, '© 2026 Andi Syahrul');
});

test('skill modes contain exactly AI, IT, and AI Agent with distinct 3D colors', () => {
  assert.equal(SKILL_MODES.length, 3);
  assert.deepEqual(
    SKILL_MODES.map((m) => m.title),
    ['AI', 'IT', 'AI Agent']
  );

  const ai = getSkillMode('ai');
  const it = getSkillMode('it');
  const agent = getSkillMode('agent');

  assert.equal(ai.accentHex, '#38BDF8');
  assert.equal(it.accentHex, '#22D3EE');
  assert.equal(agent.accentHex, '#A855F7');
  assert.ok(agent.pulseSpeed > ai.pulseSpeed, 'AI Agent should pulse faster than AI');
  assert.ok(it.pulseAmplitude < ai.pulseAmplitude, 'IT mode should be more precise/steady');
});

test('computeCardTilt centers at zero and respects max degrees', () => {
  const rect = { left: 100, top: 200, width: 300, height: 200 };

  const center = computeCardTilt(250, 300, rect, 12);
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);
  assert.equal(center.glowX, 50);
  assert.equal(center.glowY, 50);

  const topLeft = computeCardTilt(100, 200, rect, 10);
  assert.equal(topLeft.rotateX, 10);
  assert.equal(topLeft.rotateY, -10);
  assert.equal(topLeft.glowX, 0);
  assert.equal(topLeft.glowY, 0);

  const outsideBottomRight = computeCardTilt(999, 999, rect, 8);
  assert.equal(outsideBottomRight.rotateX, -8);
  assert.equal(outsideBottomRight.rotateY, 8);
  assert.equal(outsideBottomRight.glowX, 100);
  assert.equal(outsideBottomRight.glowY, 100);

  const zeroRect = computeCardTilt(50, 50, { left: 0, top: 0, width: 0, height: 0 }, 10);
  assert.deepEqual(zeroRect, { rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });
});

test('dampValue approaches target smoothly and handles non-positive dt', () => {
  assert.equal(dampValue(2, 10, 5, 0), 2);
  const step1 = dampValue(0, 10, 6, 1 / 60);
  assert.ok(step1 > 0 && step1 < 10);
  const stepLarge = dampValue(0, 10, 6, 10);
  assert.ok(Math.abs(stepLarge - 10) < 0.001);
});

test('hexToRgbNormalized parses hex strings accurately', () => {
  const [r, g, b] = hexToRgbNormalized('#38BDF8');
  assert.ok(Math.abs(r - 0x38 / 255) < 0.001);
  assert.ok(Math.abs(g - 0xbd / 255) < 0.001);
  assert.ok(Math.abs(b - 0xf8 / 255) < 0.001);
  assert.deepEqual(hexToRgbNormalized('invalid'), [1, 1, 1]);
});

test('computeOrbitScrollOffset clamps between 0 and 1 progress', () => {
  const top = computeOrbitScrollOffset(0, 600);
  assert.equal(top.progress, 0);
  assert.equal(top.scrollRotX, 0);
  assert.equal(top.scrollRotY, 0);

  const bottom = computeOrbitScrollOffset(1200, 600);
  assert.equal(bottom.progress, 1);
  assert.ok(bottom.targetY < top.targetY);
  assert.ok(bottom.scrollRotY > top.scrollRotY);
});

test('buildWhatsappUrl normalizes Indonesian local numbers', () => {
  assert.equal(buildWhatsappUrl('0895341761868'), 'https://wa.me/62895341761868');
  assert.equal(buildWhatsappUrl('62895341761868'), 'https://wa.me/62895341761868');
  assert.equal(buildWhatsappUrl('0895-3417-61868'), 'https://wa.me/62895341761868');
  assert.equal(buildWhatsappUrl(''), '');
});
