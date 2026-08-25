import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, interpolateColors, useCurrentFrame} from 'remotion';
import {BaseAtmosphere} from '../../sprint-1-base-atmosphere/BaseAtmosphere';
import {SunlightD} from '../../phase-d/PhaseD';
import {AtmosphericScattering} from '../../sprint-3-atmospheric-scattering/AtmosphericScattering';
import {IlluminatedDust} from '../phase-8-3-dust-density/DustDensity';
import {NaturalCoffeeSteam, ReadableSunlight, TinyGlints} from '../phase-8-1-atmosphere-enhancement/AtmosphereEnhancement';

const staticBackground = new URL('../../../artifacts/remotion-phase-7-layer-animation/alignment-frame.png', import.meta.url).href;
const loopFrames = 25 * 30 - 1;
const beam2Path = 'M 278 91 C 385 100 493 145 583 203 C 708 284 829 318 1025 352 C 1008 386 966 409 912 405 C 748 374 621 332 512 260 C 425 203 337 169 270 157 C 252 132 254 108 278 91 Z';

const cycle = (frame: number, phase: number, values: readonly number[]) => interpolate(((((frame / loopFrames) * 3) + phase) % 1) * 100, [0, 15, 38, 62, 84, 100], values, {
  extrapolateLeft: 'clamp',
  extrapolateRight: 'clamp',
  easing: Easing.inOut(Easing.cubic),
});

/** Deterministic incandescent temperature breathing for the two existing hanging lamps. */
export const InteriorLampBreathing = () => {
  const frame = useCurrentFrame();
  const left = cycle(frame, 0, [0.96, 0.985, 1.055, 1.025, 0.95, 0.96]);
  const right = cycle(frame, 0.41, [0.955, 1.01, 1.05, 0.99, 0.945, 0.955]);
  const leftColor = interpolateColors(left, [0.94, 1.06], ['#ffad52', '#ffc777']);
  const rightColor = interpolateColors(right, [0.94, 1.06], ['#ffab4e', '#ffc471']);
  return <svg viewBox="0 0 1672 941" style={{position: 'absolute', inset: 0, width: '100%', height: '100%', mixBlendMode: 'screen'}} aria-label="subtle incandescent lamp breathing">
    <defs>
      <filter id="p84-lamp-bulb" x="-180%" y="-180%" width="460%" height="460%"><feGaussianBlur stdDeviation="11" /></filter>
      <filter id="p84-lamp-near" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="34" /></filter>
      <radialGradient id="p84-left-lamp"><stop offset="0%" stopColor={leftColor} stopOpacity="0.88" /><stop offset="36%" stopColor={leftColor} stopOpacity="0.34" /><stop offset="100%" stopColor={leftColor} stopOpacity="0" /></radialGradient>
      <radialGradient id="p84-right-lamp"><stop offset="0%" stopColor={rightColor} stopOpacity="0.86" /><stop offset="36%" stopColor={rightColor} stopOpacity="0.31" /><stop offset="100%" stopColor={rightColor} stopOpacity="0" /></radialGradient>
      <mask id="p84-left-local-mask"><rect width="1672" height="941" fill="black" /><ellipse cx="870" cy="169" rx="148" ry="120" fill="white" /><path d="M738 40 L1004 40 L1070 340 L700 340 Z" fill="white" opacity="0.44" /></mask>
      <mask id="p84-right-local-mask"><rect width="1672" height="941" fill="black" /><ellipse cx="1636" cy="169" rx="150" ry="120" fill="white" /><path d="M1480 40 L1672 40 L1672 337 L1435 337 Z" fill="white" opacity="0.42" /></mask>
    </defs>
    <g mask="url(#p84-left-local-mask)">
      <ellipse cx="870" cy="170" rx="54" ry="49" fill="url(#p84-left-lamp)" opacity={(left - 0.94) * 0.42 + 0.062} filter="url(#p84-lamp-bulb)" />
      <ellipse cx="870" cy="176" rx="156" ry="118" fill="url(#p84-left-lamp)" opacity={(left - 0.94) * 0.25 + 0.028} filter="url(#p84-lamp-near)" />
      <path d="M746 34 C818 12 937 18 1005 52 L1017 102 C920 83 821 86 726 112 Z" fill={leftColor} opacity={(left - 0.94) * 0.12 + 0.012} filter="url(#p84-lamp-near)" />
      <path d="M778 244 C839 226 934 226 1004 252 L1000 319 C917 297 837 299 766 326 Z" fill={leftColor} opacity={(left - 0.94) * 0.11 + 0.009} filter="url(#p84-lamp-near)" />
    </g>
    <g mask="url(#p84-right-local-mask)">
      <ellipse cx="1637" cy="170" rx="55" ry="49" fill="url(#p84-right-lamp)" opacity={(right - 0.94) * 0.42 + 0.06} filter="url(#p84-lamp-bulb)" />
      <ellipse cx="1637" cy="176" rx="160" ry="118" fill="url(#p84-right-lamp)" opacity={(right - 0.94) * 0.24 + 0.026} filter="url(#p84-lamp-near)" />
      <path d="M1490 36 C1557 18 1630 18 1672 35 L1672 111 C1602 87 1533 91 1461 118 Z" fill={rightColor} opacity={(right - 0.94) * 0.12 + 0.011} filter="url(#p84-lamp-near)" />
      <path d="M1478 214 C1545 197 1621 205 1672 230 L1672 327 C1599 292 1530 293 1451 318 Z" fill={rightColor} opacity={(right - 0.94) * 0.1 + 0.008} filter="url(#p84-lamp-near)" />
    </g>
  </svg>;
};

type Beam2Dust = {x: number; y: number; size: number; peak: number; phase: number; dx: number; dy: number};
const unit = (index: number, salt: number) => {
  const value = Math.sin((index + 3) * (salt * 71.931 + 29.17)) * 43758.5453;
  return value - Math.floor(value);
};

const beam2Dust: Beam2Dust[] = Array.from({length: 44}, (_, index) => ({
  x: 330 + unit(index, 1) * 625,
  y: 132 + unit(index, 2) * 235,
  size: 1.3 + unit(index, 3) * 2.8,
  peak: 0.12 + unit(index, 4) * 0.32,
  phase: unit(index, 5),
  dx: 9 + unit(index, 6) * 24,
  dy: (unit(index, 7) - 0.5) * 24,
}));

const beam2Glints = [
  {x: 395, y: 151, phase: 0.08, size: 2.8}, {x: 522, y: 213, phase: 0.31, size: 3.4},
  {x: 658, y: 275, phase: 0.55, size: 2.6}, {x: 785, y: 325, phase: 0.74, size: 3.8},
  {x: 914, y: 360, phase: 0.92, size: 3.1},
] as const;

/** A separate narrow upper-window beam with its own scattering, dust and glints. */
export const SecondarySunlightBeam = () => {
  const frame = useCurrentFrame();
  const density = cycle(frame, 0.23, [0.82, 0.94, 1.08, 1.02, 0.86, 0.82]);
  const feather = cycle(frame, 0.23, [19, 23, 28, 24, 20, 19]);
  const shift = cycle(frame, 0.23, [0, 2, 6, 4, -1, 0]);
  const widthScale = cycle(frame, 0.23, [1, 1.006, 1.018, 1.012, 0.996, 1]);
  return <svg viewBox="0 0 1672 941" style={{position: 'absolute', inset: 0, width: '100%', height: '100%', mixBlendMode: 'screen'}} aria-label="secondary sunlight beam">
    <defs>
      <clipPath id="p84-beam2-clip"><path d={beam2Path} /></clipPath>
      <filter id="p84-beam2-feather" x="-60%" y="-80%" width="220%" height="260%"><feGaussianBlur stdDeviation={feather} /></filter>
      <filter id="p84-beam2-scatter" x="-80%" y="-120%" width="260%" height="340%"><feGaussianBlur stdDeviation="46" /></filter>
      <filter id="p84-beam2-glint" x="-160%" y="-160%" width="420%" height="420%"><feGaussianBlur stdDeviation="0.8" /></filter>
      <linearGradient id="p84-beam2-gradient" x1="270" y1="120" x2="1020" y2="370" gradientUnits="userSpaceOnUse"><stop stopColor="#fff8df" stopOpacity="0.18" /><stop offset="18%" stopColor="#fff3cf" stopOpacity="0.68" /><stop offset="57%" stopColor="#ffecc3" stopOpacity="0.78" /><stop offset="100%" stopColor="#ffe7b5" stopOpacity="0" /></linearGradient>
      <radialGradient id="p84-beam2-scattering"><stop stopColor="#fff6df" stopOpacity="0.52" /><stop offset="100%" stopColor="#fff0cc" stopOpacity="0" /></radialGradient>
    </defs>
    <g clipPath="url(#p84-beam2-clip)" transform={`translate(${shift} ${shift * 0.35}) translate(660 245) scale(1 ${widthScale}) translate(-660 -245)`}>
      <path d={beam2Path} fill="url(#p84-beam2-gradient)" opacity={0.38 * density} filter="url(#p84-beam2-feather)" />
      <ellipse cx="625" cy="250" rx="255" ry="54" fill="url(#p84-beam2-scattering)" opacity={0.13 * density} transform="rotate(19 625 250)" filter="url(#p84-beam2-scatter)" />
      <ellipse cx="835" cy="328" rx="160" ry="38" fill="url(#p84-beam2-scattering)" opacity={0.09 * density} transform="rotate(16 835 328)" filter="url(#p84-beam2-scatter)" />
      {beam2Dust.map((dust, index) => {
        const progress = ((((frame / loopFrames) * 3) + dust.phase) % 1);
        const life = interpolate(progress, [0, 0.16, 0.46, 0.78, 1], [0.35, 0.85, 1, 0.64, 0.35], {easing: Easing.inOut(Easing.cubic)});
        const x = dust.x + interpolate(progress, [0, 0.5, 1], [0, dust.dx, 0], {easing: Easing.inOut(Easing.cubic)});
        const y = dust.y + interpolate(progress, [0, 0.45, 1], [0, dust.dy, 0], {easing: Easing.inOut(Easing.cubic)});
        return <circle key={index} cx={x} cy={y} r={dust.size / 2} fill={index % 6 === 0 ? '#f4f7ee' : '#fff0cb'} opacity={dust.peak * life * density} />;
      })}
      {beam2Glints.map((glint, index) => {
        const progress = ((((frame / loopFrames) * 3) + glint.phase) % 1);
        const opacity = interpolate(progress, [0, 0.035, 0.08, 0.14, 1], [0, 0.72, 0.34, 0, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
        return <circle key={glint.x} cx={glint.x + progress * 5} cy={glint.y - progress * 3} r={glint.size / 2} fill="#fff8e5" opacity={opacity} filter="url(#p84-beam2-glint)" />;
      })}
    </g>
  </svg>;
};

const ApprovedPhase83 = () => <><BaseAtmosphere /><SunlightD /><ReadableSunlight /><AtmosphericScattering /></>;

export const FullPreview = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}>
  <Img src={staticBackground} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
  <ApprovedPhase83 />
  <SecondarySunlightBeam />
  <InteriorLampBreathing />
  <IlluminatedDust density="dense" />
  <TinyGlints />
  <NaturalCoffeeSteam />
</AbsoluteFill>;

export const Beam2Only = () => <AbsoluteFill style={{background: '#251a10', overflow: 'hidden'}}><SecondarySunlightBeam /></AbsoluteFill>;

export const LampOnly = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}><Img src={staticBackground} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} /><InteriorLampBreathing /></AbsoluteFill>;
