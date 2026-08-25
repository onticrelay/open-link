import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, useCurrentFrame} from 'remotion';
import {BaseAtmosphere} from '../../sprint-1-base-atmosphere/BaseAtmosphere';
import {SunlightD} from '../../phase-d/PhaseD';
import {AtmosphericScattering} from '../../sprint-3-atmospheric-scattering/AtmosphericScattering';

const full = {position: 'absolute' as const, inset: 0, width: '100%', height: '100%'};
const staticBackground = new URL('../../../artifacts/remotion-phase-7-layer-animation/alignment-frame.png', import.meta.url).href;
const masterFrames = 25 * 30 - 1;
const beamPath = 'M 132 106 C 230 105 330 135 402 202 L 919 786 C 802 826 660 820 564 753 L 145 243 C 115 197 107 145 132 106 Z';
const localCycleFrames = masterFrames / 5;
const rhythm = [0, 0.16, 0.37, 0.60, 0.82, 1].map((point) => point * localCycleFrames);
const local = (frame: number, values: readonly number[]) => interpolate(((frame / masterFrames) * 5 % 1) * localCycleFrames, rhythm, values, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});

/** A local reinforcement of the approved light beam: no global exposure or beam translation. */
export const ReadableSunlight = () => {
  const frame = useCurrentFrame();
  const density = local(frame, [0.10, 0.30, 0.14, 0.34, 0.18, 0.10]);
  const spread = local((frame + 61) % masterFrames, [0.92, 1.08, 0.97, 1.11, 1.00, 0.92]);
  const shift = local((frame + 127) % masterFrames, [-10, 7, -4, 13, 2, -10]);
  const scatter = local((frame + 203) % masterFrames, [0.035, 0.11, 0.05, 0.13, 0.065, 0.035]);
  const feather = local((frame + 279) % masterFrames, [25, 38, 29, 43, 32, 25]);
  return <svg viewBox="0 0 1672 941" style={full} aria-label="readable local sunlight variation"><defs>
    <clipPath id="p81-beam"><path d={beamPath} /></clipPath>
    <filter id="p81-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={feather} /></filter>
    <filter id="p81-wide" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="54" /></filter>
    <radialGradient id="p81-concentration"><stop offset="0%" stopColor="#fff9e5" stopOpacity="0.9" /><stop offset="54%" stopColor="#fff0bd" stopOpacity="0.48" /><stop offset="100%" stopColor="#ffe2a3" stopOpacity="0" /></radialGradient>
    <radialGradient id="p81-scatter"><stop offset="0%" stopColor="#fff9eb" stopOpacity="0.78" /><stop offset="100%" stopColor="#fff3cf" stopOpacity="0" /></radialGradient>
  </defs><g clipPath="url(#p81-beam)">
    <g transform={`translate(${shift} ${shift * 0.46}) translate(548 486) scale(${spread} ${spread}) translate(-548 -486)`}>
      <ellipse cx="545" cy="486" rx="228" ry="70" fill="url(#p81-concentration)" opacity={density} transform="rotate(43 545 486)" filter="url(#p81-soft)" />
      <ellipse cx="442" cy="389" rx="142" ry="50" fill="url(#p81-scatter)" opacity={scatter} transform="rotate(43 442 389)" filter="url(#p81-wide)" />
      <ellipse cx="676" cy="629" rx="158" ry="54" fill="url(#p81-scatter)" opacity={scatter * 0.72} transform="rotate(43 676 629)" filter="url(#p81-wide)" />
    </g>
  </g></svg>;
};

type DustRegion = {count: number; x: number; y: number; width: number; height: number; seed: number};
type DustParticle = {x: number; y: number; size: number; opacity: number; dx: number; rise: number; phase: number; repeats: number; bright: boolean};
const unit = (index: number, salt: number) => ((index * (73 + salt * 18) + 19 + salt * 97) % 997) / 997;
const dustRegions: DustRegion[] = [
  {count: 28, x: 270, y: 245, width: 390, height: 330, seed: 1},
  {count: 10, x: 815, y: 430, width: 590, height: 245, seed: 7},
  {count: 6, x: 145, y: 635, width: 355, height: 170, seed: 13},
  {count: 6, x: 655, y: 345, width: 345, height: 275, seed: 19},
];
const dustRepeats = [3, 4, 5] as const;
const illuminatedDust: DustParticle[] = dustRegions.flatMap((region, regionIndex) => Array.from({length: region.count}, (_, localIndex) => {
  const index = localIndex + region.seed * 31;
  return {
    x: region.x + unit(index, 1) * region.width,
    y: region.y + unit(index, 2) * region.height,
    size: 1.5 + unit(index, 3) * 3.5,
    opacity: 0.15 + unit(index, 4) * 0.30,
    dx: (unit(index, 5) - 0.5) * (regionIndex === 0 ? 30 : 22),
    rise: 10 + unit(index, 6) * 20,
    phase: Math.floor(unit(index, 7) * masterFrames),
    repeats: dustRepeats[(localIndex + regionIndex) % dustRepeats.length] ?? 4,
    bright: (localIndex + regionIndex * 2) % 6 === 0,
  };
}));
const dustNodes = [0, 0.18, 0.44, 0.72, 1];
const dustValue = (frame: number, particle: DustParticle, values: readonly number[]) => {
  const progress = (((frame + particle.phase) / masterFrames) * particle.repeats % 1);
  return interpolate(progress, dustNodes, values, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
};

/** Four restrained spatial clusters make the air readable without becoming full-screen snowfall. */
export const IlluminatedDust = () => {
  const frame = useCurrentFrame();
  return <svg viewBox="0 0 1672 941" style={full} aria-label="illuminated drifting dust"><defs><filter id="p82-dust-soft"><feGaussianBlur stdDeviation="0.28" /></filter></defs>{illuminatedDust.map((particle, index) => {
    const x = particle.x + dustValue(frame, particle, [0, particle.dx * 0.35, particle.dx, particle.dx * -0.22, 0]);
    const y = particle.y + dustValue(frame, particle, [0, particle.rise * -0.3, -particle.rise, particle.rise * -0.62, 0]);
    const breath = dustValue(frame, particle, [0.68, 1, 0.76, 0.92, 0.68]);
    const eventProgress = (((frame + particle.phase + 97) / masterFrames) * particle.repeats % 1);
    const brightEvent = particle.bright ? interpolate(eventProgress, [0, 0.06, 0.14, 0.22, 1], [0, 0.30, 0.16, 0, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)}) : 0;
    return <circle key={index} cx={x} cy={y} r={particle.size / 2} fill={index % 4 === 0 ? '#ffe4aa' : '#fff1d2'} opacity={Math.min(0.65, particle.opacity * breath + brightEvent)} filter="url(#p82-dust-soft)" />;
  })}</svg>;
};

const glintEvents = [
  {x: 336, y: 302, start: 28, life: 34, size: 3.4}, {x: 422, y: 372, start: 96, life: 47, size: 2.8},
  {x: 516, y: 463, start: 171, life: 39, size: 4.2}, {x: 612, y: 548, start: 248, life: 53, size: 3.1},
  {x: 701, y: 633, start: 326, life: 42, size: 4.6}, {x: 872, y: 484, start: 392, life: 36, size: 2.7},
  {x: 1016, y: 524, start: 459, life: 49, size: 3.8}, {x: 1184, y: 568, start: 532, life: 41, size: 3.0},
  {x: 1336, y: 516, start: 611, life: 54, size: 4.4}, {x: 562, y: 414, start: 686, life: 38, size: 2.5},
] as const;

export const TinyGlints = () => {
  const frame = useCurrentFrame();
  return <svg viewBox="0 0 1672 941" style={full} aria-label="occasional air glints"><defs><filter id="p82-glint-soft"><feGaussianBlur stdDeviation="0.65" /></filter></defs>{glintEvents.map((glint, index) => {
    const age = (frame - glint.start + masterFrames) % masterFrames;
    if (age >= glint.life) return null;
    const progress = age / glint.life;
    const opacity = interpolate(progress, [0, 0.22, 0.68, 1], [0, 0.58, 0.18, 0], {easing: Easing.inOut(Easing.cubic)});
    return <circle key={index} cx={glint.x + progress * (index % 2 ? -4 : 4)} cy={glint.y - progress * 3} r={glint.size / 2} fill="#fff5d7" opacity={opacity} filter="url(#p82-glint-soft)" />;
  })}</svg>;
};

const steamRibbons = [
  {path: 'M 248 724 C 230 704 273 686 248 663 C 222 640 281 617 254 588', phase: 0, life: 4},
  {path: 'M 256 724 C 282 704 235 683 264 659 C 291 635 237 610 274 581', phase: 0.21, life: 5},
  {path: 'M 266 724 C 239 700 291 680 262 652 C 238 627 293 605 262 576', phase: 0.47, life: 6},
  {path: 'M 275 724 C 301 701 250 678 282 651 C 310 627 256 602 292 574', phase: 0.69, life: 5},
] as const;

/** Narrow at the cup, progressively softer and wider aloft; the gradient prevents bar-like tops. */
export const NaturalCoffeeSteam = () => {
  const frame = useCurrentFrame();
  return <svg viewBox="0 0 1672 941" style={full} aria-label="natural rising coffee vapor"><defs>
    <linearGradient id="p81-steam-alpha" x1="0" y1="724" x2="0" y2="594" gradientUnits="userSpaceOnUse"><stop offset="0%" stopColor="#fff1d7" stopOpacity="0.92" /><stop offset="36%" stopColor="#fff1d7" stopOpacity="0.58" /><stop offset="72%" stopColor="#fff1d7" stopOpacity="0.18" /><stop offset="100%" stopColor="#fff1d7" stopOpacity="0" /></linearGradient>
    {steamRibbons.map((ribbon, index) => { const p = (((frame / masterFrames) * (25 / ribbon.life)) + ribbon.phase) % 1; const blur = interpolate(p, [0, 0.5, 1], [0.7, 1.8, 3.8]); return <filter id={`p81-steam-${index}`} key={ribbon.path} x="-80%" y="-40%" width="260%" height="180%"><feGaussianBlur stdDeviation={blur} /></filter>; })}
  </defs>{steamRibbons.map((ribbon, index) => {
    const p = (((frame / masterFrames) * (25 / ribbon.life)) + ribbon.phase) % 1;
    const rise = interpolate(p, [0, 0.22, 0.70, 1], [0, -4, -19, -29]);
    const drift = interpolate(p, [0, 0.28, 0.62, 1], [0, index % 2 ? -3.5 : 3.5, index % 2 ? 5.5 : -5.5, index % 2 ? -2 : 2]);
    const expansion = interpolate(p, [0, 0.42, 1], [1, 1.18, 1.38]);
    const opacity = interpolate(p, [0, 0.12, 0.58, 1], [0.18, 0.25, 0.13, 0]);
    return <path key={ribbon.path} d={ribbon.path} fill="none" stroke="url(#p81-steam-alpha)" strokeWidth="7.4" strokeLinecap="round" opacity={opacity} transform={`translate(${drift} ${rise}) translate(262 724) scale(${expansion} 1) translate(-262 -724)`} filter={`url(#p81-steam-${index})`} />;
  })}</svg>;
};

const enhancedLight = <><BaseAtmosphere /><SunlightD /><ReadableSunlight /><AtmosphericScattering /></>;
export const EnhancedAtmospherePreview = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}><Img src={staticBackground} style={{...full, objectFit: 'cover'}} />{enhancedLight}<IlluminatedDust /><TinyGlints /><NaturalCoffeeSteam /></AbsoluteFill>;
export const SunlightOnly = () => <AbsoluteFill style={{background: '#251a10', overflow: 'hidden'}}>{enhancedLight}</AbsoluteFill>;
export const DustOnly = () => <AbsoluteFill style={{background: '#251a10', overflow: 'hidden'}}><IlluminatedDust /></AbsoluteFill>;
export const GlintsOnly = () => <AbsoluteFill style={{background: '#251a10', overflow: 'hidden'}}><TinyGlints /></AbsoluteFill>;
export const SteamOnly = () => <AbsoluteFill style={{background: '#251a10', overflow: 'hidden'}}><NaturalCoffeeSteam /></AbsoluteFill>;
