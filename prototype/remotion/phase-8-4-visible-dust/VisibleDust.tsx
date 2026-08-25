import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, useCurrentFrame} from 'remotion';
import {BaseAtmosphere} from '../../sprint-1-base-atmosphere/BaseAtmosphere';
import {SunlightD} from '../../phase-d/PhaseD';
import {AtmosphericScattering} from '../../sprint-3-atmospheric-scattering/AtmosphericScattering';
import {NaturalCoffeeSteam, ReadableSunlight, TinyGlints} from '../phase-8-1-atmosphere-enhancement/AtmosphereEnhancement';

type RegionKey = 'beam' | 'central' | 'coffee' | 'right';
type MotionKind = 'rise' | 'light-path' | 'horizontal' | 'near-arc';
type Depth = 'far' | 'mid' | 'near';

type DustRegion = {
  key: RegionKey;
  count: number;
  x: number;
  y: number;
  width: number;
  height: number;
  retentionMin: number;
  retentionMax: number;
  seed: number;
};

type DustParticle = {
  x: number;
  y: number;
  size: number;
  peakOpacity: number;
  retention: number;
  dx: number;
  dy: number;
  arc: number;
  phase: number;
  repeats: 3 | 4 | 5;
  depth: Depth;
  motion: MotionKind;
  color: string;
  region: RegionKey;
};

type BrightEvent = {
  x: number;
  y: number;
  size: number;
  peakOpacity: number;
  lifeFraction: number;
  phase: number;
  repeats: 3 | 4 | 5;
  dx: number;
  dy: number;
};

const staticBackground = new URL('../../../artifacts/remotion-phase-7-layer-animation/alignment-frame.png', import.meta.url).href;
const loopFrames = 25 * 30 - 1;

const regions: DustRegion[] = [
  {key: 'beam', count: 145, x: 165, y: 135, width: 720, height: 610, retentionMin: 0.82, retentionMax: 1, seed: 13},
  {key: 'central', count: 95, x: 570, y: 245, width: 760, height: 390, retentionMin: 0.58, retentionMax: 0.75, seed: 41},
  {key: 'coffee', count: 48, x: 105, y: 455, width: 500, height: 285, retentionMin: 0.50, retentionMax: 0.68, seed: 73},
  {key: 'right', count: 32, x: 1180, y: 175, width: 390, height: 285, retentionMin: 0.42, retentionMax: 0.60, seed: 101},
];

const unit = (index: number, salt: number) => {
  const value = Math.sin((index + 1) * (salt * 83.117 + 21.91)) * 43758.5453123;
  return value - Math.floor(value);
};

const isForbidden = (x: number, y: number) => (
  (x > 1010 && x < 1215 && y > 318 && y < 430) ||
  (x > 805 && x < 1535 && y > 430 && y < 742) ||
  (x > 465 && x < 650 && y > 460 && y < 700) ||
  (x > 25 && x < 520 && y > 635 && y < 850) ||
  (x > 920 && x < 1275 && y > 690 && y < 865) ||
  (x > 1015 && x < 1155 && y > 168 && y < 320)
);

const safePosition = (region: DustRegion, index: number) => {
  for (let attempt = 0; attempt < 8; attempt++) {
    const x = region.x + unit(index, 1 + attempt * 2) * region.width;
    const y = region.y + unit(index, 2 + attempt * 2) * region.height;
    if (!isForbidden(x, y)) return {x, y};
  }
  return {x: region.x + region.width * 0.18, y: region.y + region.height * 0.22};
};

const sizeFor = (index: number) => {
  const tier = index % 100;
  const within = unit(index, 31);
  if (tier < 55) return 1 + within * 0.8;
  if (tier < 85) return 1.9 + within * 0.9;
  if (tier < 97) return 2.9 + within * 1.1;
  return 4.1 + within * 1.1;
};

const opacityFor = (index: number) => {
  const tier = (index * 37) % 100;
  const within = unit(index, 37);
  if (tier < 45) return 0.22 + within * 0.16;
  if (tier < 80) return 0.39 + within * 0.16;
  if (tier < 95) return 0.56 + within * 0.12;
  return 0.69 + within * 0.13;
};

const motionFor = (index: number): MotionKind => {
  const tier = (index * 29) % 100;
  if (tier < 45) return 'rise';
  if (tier < 75) return 'light-path';
  if (tier < 90) return 'horizontal';
  return 'near-arc';
};

const vectorFor = (index: number, motion: MotionKind) => {
  const magnitudeX = 15 + unit(index, 43) * 40;
  const magnitudeY = 20 + unit(index, 47) * 55;
  if (motion === 'rise') return {dx: (unit(index, 49) - 0.5) * magnitudeX, dy: -magnitudeY};
  if (motion === 'light-path') return {dx: magnitudeX, dy: magnitudeY * 0.72};
  if (motion === 'horizontal') return {dx: (index % 2 ? -1 : 1) * magnitudeX, dy: (unit(index, 53) - 0.5) * 16};
  return {dx: (index % 2 ? -1 : 1) * magnitudeX, dy: -magnitudeY * 0.55};
};

const ordinaryDust: DustParticle[] = regions.flatMap((region, regionIndex) => Array.from({length: region.count}, (_, localIndex) => {
  const index = localIndex + region.seed * 97;
  const globalIndex = regions.slice(0, regionIndex).reduce((sum, entry) => sum + entry.count, 0) + localIndex;
  const size = sizeFor(globalIndex);
  const motion = motionFor(globalIndex);
  const vector = vectorFor(index, motion);
  const position = safePosition(region, index);
  const depth: Depth = size < 1.9 ? 'far' : size < 4.1 ? 'mid' : 'near';
  return {
    ...position,
    size,
    peakOpacity: opacityFor(globalIndex),
    retention: region.retentionMin + unit(index, 59) * (region.retentionMax - region.retentionMin),
    dx: vector.dx * (depth === 'far' ? 0.72 : depth === 'near' ? 1.12 : 1),
    dy: vector.dy * (depth === 'far' ? 0.72 : depth === 'near' ? 1.12 : 1),
    arc: (6 + unit(index, 61) * (motion === 'near-arc' ? 20 : 10)) * (index % 2 ? -1 : 1),
    phase: Math.floor(unit(index, 67) * loopFrames),
    repeats: ([3, 4, 5] as const)[index % 3] ?? 4,
    depth,
    motion,
    color: globalIndex % 11 === 0 ? '#eef4ee' : globalIndex % 4 === 0 ? '#ffe4a8' : '#fff1cf',
    region: region.key,
  };
}));

const brightAnchors = [
  [300, 250], [382, 330], [468, 408], [548, 492], [632, 575], [722, 650],
  [775, 360], [895, 385], [985, 405], [690, 315], [255, 555], [320, 600],
  [390, 520], [1240, 290], [1360, 335], [1470, 380],
] as const;

const brightEvents: BrightEvent[] = brightAnchors.map(([x, y], index) => ({
  x,
  y,
  size: 2.5 + unit(index, 71) * 2.5,
  peakOpacity: 0.65 + unit(index, 73) * 0.25,
  lifeFraction: (0.6 + unit(index, 79) * 0.8) / (index % 3 === 0 ? 8.33 : index % 3 === 1 ? 6.25 : 5),
  phase: unit(index, 83),
  repeats: ([3, 4, 5] as const)[index % 3] ?? 4,
  dx: (unit(index, 89) - 0.5) * 28,
  dy: -12 - unit(index, 97) * 20,
}));

const progressFor = (frame: number, phase: number, repeats: number) => (((frame / loopFrames) * repeats) + phase) % 1;

export const ClearlyVisibleDust = () => {
  const frame = useCurrentFrame();
  return <svg viewBox="0 0 1672 941" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} aria-label="clearly visible sunlit dust">
    <defs>
      <filter id="p84-far" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="0.18" /></filter>
      <filter id="p84-mid" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="0.32" /></filter>
      <filter id="p84-near" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="1.25" /></filter>
      <filter id="p84-event" x="-180%" y="-180%" width="460%" height="460%"><feGaussianBlur stdDeviation="0.85" /></filter>
      <mask id="p84-exclusion-mask" maskUnits="userSpaceOnUse">
        <rect width="1672" height="941" fill="white" />
        <ellipse cx="1110" cy="770" rx="185" ry="112" fill="black" />
        <ellipse cx="1105" cy="370" rx="145" ry="68" fill="black" />
        <rect x="820" y="430" width="705" height="312" rx="34" fill="black" />
        <rect x="475" y="470" width="170" height="220" rx="22" fill="black" />
        <ellipse cx="285" cy="735" rx="250" ry="118" fill="black" />
        <rect x="1020" y="170" width="135" height="150" rx="18" fill="black" />
      </mask>
    </defs>
    <g mask="url(#p84-exclusion-mask)">
      {ordinaryDust.map((particle, index) => {
        const progress = progressFor(frame, particle.phase / loopFrames, particle.repeats);
        const x = particle.x + interpolate(progress, [0, 0.28, 0.56, 0.82, 1], [0, particle.dx * 0.38, particle.dx, particle.dx * -0.18, 0], {easing: Easing.inOut(Easing.cubic)});
        const y = particle.y + interpolate(progress, [0, 0.30, 0.64, 0.84, 1], [0, particle.dy * 0.35, particle.dy, particle.dy * 0.56, 0], {easing: Easing.inOut(Easing.cubic)});
        const curve = Math.sin(progress * Math.PI * 2) * particle.arc;
        const lifecycle = interpolate(progress, [0, 0.10, 0.28, 0.68, 0.90, 1], [0.58, 0.82, 1, 0.94, 0.74, 0.58], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
        return <circle key={`${particle.region}-${index}`} cx={x + curve} cy={y + curve * 0.28} r={particle.size / 2} fill={particle.color} opacity={particle.peakOpacity * lifecycle * particle.retention} filter={`url(#p84-${particle.depth})`} />;
      })}
      {brightEvents.map((event, index) => {
        const progress = progressFor(frame, event.phase, event.repeats);
        const eventOpacity = interpolate(progress, [0, event.lifeFraction * 0.22, event.lifeFraction * 0.62, event.lifeFraction, 1], [0, event.peakOpacity, event.peakOpacity * 0.72, 0, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
        const travel = Math.min(1, progress / event.lifeFraction);
        return <circle key={`bright-${index}`} cx={event.x + event.dx * travel} cy={event.y + event.dy * travel} r={event.size / 2} fill={index % 4 === 0 ? '#f5f7ed' : '#fff0c8'} opacity={eventOpacity} filter="url(#p84-event)" />;
      })}
    </g>
  </svg>;
};

const ApprovedLight = () => <><BaseAtmosphere /><SunlightD /><ReadableSunlight /><AtmosphericScattering /></>;

export const VisibleDustFullPreview = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}>
  <Img src={staticBackground} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
  <ApprovedLight />
  <ClearlyVisibleDust />
  <TinyGlints />
  <NaturalCoffeeSteam />
</AbsoluteFill>;

export const VisibleDustOnly = () => <AbsoluteFill style={{background: '#251a10', overflow: 'hidden'}}><ClearlyVisibleDust /></AbsoluteFill>;

export const VisibleDustLightBackground = () => <AbsoluteFill style={{background: '#b78f5e', overflow: 'hidden'}}><ClearlyVisibleDust /></AbsoluteFill>;
