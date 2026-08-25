import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {BaseAtmosphere} from '../../sprint-1-base-atmosphere/BaseAtmosphere';
import {SunlightD} from '../../phase-d/PhaseD';
import {AtmosphericScattering} from '../../sprint-3-atmospheric-scattering/AtmosphericScattering';
import {ReadableSunlight, TinyGlints} from '../phase-8-1-atmosphere-enhancement/AtmosphereEnhancement';
import {ClearlyVisibleDust} from '../phase-8-4-visible-dust/VisibleDust';
import {EnhancedCoffeeSteam, EnhancedOutsideAtmosphere} from '../phase-9-1-visibility-enhancement/VisibilityEnhancement';
import {SmoothPlantWind, StrongerGroundLight} from '../phase-9-2-motion-refinement/MotionRefinement';

const background = staticFile('assets/ui/background/bg.png');
const asset = (name: string) => staticFile(`assets/ui/background/animated-layers/${name}`);
const loopFrames = 25 * 30 - 1;
const fullCanvasStyle = {position: 'absolute' as const, left: 0, top: 0, width: 1672, height: 941};
const fullSvgStyle = {...fullCanvasStyle, pointerEvents: 'none' as const};
const BaseBackground = () => <Img src={background} style={fullCanvasStyle} />;
const cosineEase = (p: number) => (1 - Math.cos(Math.PI * p)) / 2;

const breath = (frame: number, repeats: number, phase: number, inhaleEnd: number, holdEnd: number) => {
  const p = ((frame / loopFrames) * repeats + phase) % 1;
  if (p < inhaleEnd) return cosineEase(p / inhaleEnd);
  if (p < holdEnd) return 1;
  return 1 - cosineEase((p - holdEnd) / (1 - holdEnd));
};

export const StaggeredCatBreathing = () => {
  const frame = useCurrentFrame();
  // Independent master-loop harmonics: 2.78s and 3.57s. Phase choices place
  // Counter in mid-exhale and Basket in inhale at frame zero.
  const counter = breath(frame, 9, 0.62, 0.38, 0.43);
  const basket = breath(frame, 7, 0.245, 0.43, 0.495);
  return <>
    <Img src={asset('cat-counter.png')} style={{...fullCanvasStyle, transformOrigin: '1103px 401px', scale: `${1 + counter * 0.013} ${1 + counter * 0.037}`, translate: `0px ${-counter * 1.48}px`}} />
    <Img src={asset('cat-basket.png')} style={{...fullCanvasStyle, transformOrigin: '1152px 811px', scale: `${1 + basket * 0.0105} ${1 + basket * 0.03}`, translate: `0px ${-basket * 0.92}px`}} />
  </>;
};

const harmonicPulse = (frame: number, repeats: number, phase: number) => {
  const t = frame / loopFrames;
  const tau = Math.PI * 2;
  const primary = Math.sin(tau * (repeats * t + phase));
  const secondary = Math.sin(tau * ((repeats * 2) * t + phase * 1.63 + 0.18));
  const broad = Math.sin(tau * (t + phase * 0.47 + 0.31));
  return Math.max(-1, Math.min(1, primary * 0.72 + secondary * 0.16 + broad * 0.12));
};

type LampProps = {id: string; cx: number; cy: number; pulse: number; surfacePath: string};
const Lamp = ({id, cx, cy, pulse, surfacePath}: LampProps) => {
  const normalized = (pulse + 1) / 2;
  const coreOpacity = interpolate(normalized, [0, 1], [0.18, 0.39]);
  const haloOpacity = interpolate(normalized, [0, 1], [0.12, 0.28]);
  const surfaceOpacity = interpolate(normalized, [0, 1], [0.04, 0.115]);
  const haloScale = interpolate(normalized, [0, 1], [0.94, 1.08]);
  const blur = interpolate(normalized, [0, 1], [24, 33]);
  return <g>
    <defs>
      <radialGradient id={`${id}-core`}><stop offset="0%" stopColor="#fff0b0" stopOpacity="1" /><stop offset="48%" stopColor="#ffc35e" stopOpacity="0.72" /><stop offset="100%" stopColor="#e88b22" stopOpacity="0" /></radialGradient>
      <radialGradient id={`${id}-halo`}><stop offset="0%" stopColor="#ffd277" stopOpacity="0.8" /><stop offset="46%" stopColor="#f2a335" stopOpacity="0.35" /><stop offset="100%" stopColor="#d37a16" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${id}-surface`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#ffd98a" stopOpacity="0.78" /><stop offset="100%" stopColor="#e99b38" stopOpacity="0" /></linearGradient>
      <filter id={`${id}-core-soft`} x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7" /></filter>
      <filter id={`${id}-halo-soft`} x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation={blur} /></filter>
      <filter id={`${id}-surface-soft`} x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation="21" /></filter>
    </defs>
    <ellipse cx={cx} cy={cy + 8} rx="43" ry="31" fill={`url(#${id}-core)`} opacity={coreOpacity} filter={`url(#${id}-core-soft)`} style={{mixBlendMode: 'screen'}} />
    <ellipse cx={cx} cy={cy + 17} rx="91" ry="70" fill={`url(#${id}-halo)`} opacity={haloOpacity} transform={`translate(${cx} ${cy + 17}) scale(${haloScale}) translate(${-cx} ${-(cy + 17)})`} filter={`url(#${id}-halo-soft)`} style={{mixBlendMode: 'screen'}} />
    <path d={surfacePath} fill={`url(#${id}-surface)`} opacity={surfaceOpacity} filter={`url(#${id}-surface-soft)`} style={{mixBlendMode: 'soft-light'}} />
  </g>;
};

export const LampBreathing = () => {
  const frame = useCurrentFrame();
  // Four and three repeats close exactly: effective 6.25s and 8.33s loops.
  const left = harmonicPulse(frame, 4, 0.064);
  const right = harmonicPulse(frame, 3, 0.252);
  return <svg viewBox="0 0 1672 941" style={fullSvgStyle} aria-label="independent warm hanging lamp breathing">
    <Lamp id="p93-left-lamp" cx={865} cy={163} pulse={left} surfacePath="M 760 74 C 825 50 944 59 1000 104 L 981 229 C 925 247 829 242 779 212 Z" />
    <Lamp id="p93-right-lamp" cx={1636} cy={162} pulse={right} surfacePath="M 1518 73 C 1572 51 1668 58 1672 66 L 1672 276 C 1612 274 1550 251 1518 217 Z" />
  </svg>;
};

export const SecondarySunlightBeam = () => {
  const frame = useCurrentFrame();
  const t = frame / loopFrames;
  const tau = Math.PI * 2;
  const wave = Math.sin(tau * (3 * t + 0.192)) * 0.72 + Math.sin(tau * (6 * t + 0.71)) * 0.18 + Math.sin(tau * (t + 0.37)) * 0.1;
  const opacity = 1 + wave * 0.1;
  const featherScale = 1 + wave * 0.065;
  const drift = wave * 3.6;
  const beamPath = 'M 70 79 C 119 64 178 74 218 109 L 676 459 C 634 515 574 535 519 500 L 96 202 C 62 171 47 111 70 79 Z';
  return <svg viewBox="0 0 1672 941" style={fullSvgStyle} aria-label="weak secondary upper-left sunlight beam"><defs>
    <clipPath id="p93-secondary-clip"><path d={beamPath} /></clipPath>
    <linearGradient id="p93-secondary-core" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fffbea" stopOpacity="0.08" /><stop offset="30%" stopColor="#fff3cd" stopOpacity="0.31" /><stop offset="72%" stopColor="#ffe9b4" stopOpacity="0.22" /><stop offset="100%" stopColor="#fff3d4" stopOpacity="0" /></linearGradient>
    <radialGradient id="p93-secondary-scatter"><stop offset="0%" stopColor="#fff8df" stopOpacity="0.62" /><stop offset="100%" stopColor="#fff0c5" stopOpacity="0" /></radialGradient>
    <filter id="p93-secondary-core-soft" x="-40%" y="-50%" width="180%" height="200%"><feGaussianBlur stdDeviation="18" /></filter>
    <filter id="p93-secondary-feather" x="-50%" y="-60%" width="200%" height="220%"><feGaussianBlur stdDeviation="38" /></filter>
    <filter id="p93-secondary-scatter-soft" x="-70%" y="-80%" width="240%" height="260%"><feGaussianBlur stdDeviation="48" /></filter>
  </defs>
    <path d="M 45 57 C 120 31 200 50 251 92 L 717 447 C 666 543 572 568 492 520 L 68 218 C 27 179 17 100 45 57 Z" fill="#fff0c5" opacity={0.044 * opacity} filter="url(#p93-secondary-feather)" transform={`translate(362 290) scale(${featherScale}) translate(-362 -290)`} />
    <path d={beamPath} fill="url(#p93-secondary-core)" opacity={0.31 * opacity} filter="url(#p93-secondary-core-soft)" />
    <g clipPath="url(#p93-secondary-clip)" transform={`translate(${drift} ${drift * 0.52})`}>
      <ellipse cx="387" cy="307" rx="176" ry="54" fill="url(#p93-secondary-scatter)" opacity={0.078 * opacity} transform="rotate(38 387 307)" filter="url(#p93-secondary-scatter-soft)" />
      <ellipse cx="520" cy="411" rx="112" ry="38" fill="url(#p93-secondary-scatter)" opacity={0.052 * opacity} transform="rotate(38 520 411)" filter="url(#p93-secondary-scatter-soft)" />
    </g>
  </svg>;
};

const ApprovedPrimaryAtmosphere = () => <><BaseAtmosphere /><SunlightD /><ReadableSunlight /><AtmosphericScattering /></>;
const isolate = (layer: React.ReactNode, dark = false) => <AbsoluteFill style={{background: dark ? '#241a10' : '#3b210d', overflow: 'hidden'}}>{!dark && <BaseBackground />}{layer}</AbsoluteFill>;

export const CatStaggeredOnly = () => isolate(<StaggeredCatBreathing />);
export const LampBreathingOnly = () => isolate(<LampBreathing />);
export const SecondaryBeamOnly = () => isolate(<SecondarySunlightBeam />, true);

export const FullLifeLightPreview = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}>
  <BaseBackground />
  <EnhancedOutsideAtmosphere />
  <StrongerGroundLight />
  <ApprovedPrimaryAtmosphere />
  <SecondarySunlightBeam />
  <LampBreathing />
  <SmoothPlantWind />
  <StaggeredCatBreathing />
  <ClearlyVisibleDust />
  <TinyGlints />
  <EnhancedCoffeeSteam />
</AbsoluteFill>;
