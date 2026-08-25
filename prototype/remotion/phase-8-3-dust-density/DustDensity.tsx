import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, useCurrentFrame} from 'remotion';
import {BaseAtmosphere} from '../../sprint-1-base-atmosphere/BaseAtmosphere';
import {SunlightD} from '../../phase-d/PhaseD';
import {AtmosphericScattering} from '../../sprint-3-atmospheric-scattering/AtmosphericScattering';
import {NaturalCoffeeSteam, ReadableSunlight, TinyGlints} from '../phase-8-1-atmosphere-enhancement/AtmosphereEnhancement';

export type DustDensity = 'medium' | 'dense' | 'strong';

type DustRegion = {
  key: 'beam' | 'mid' | 'near';
  share: number;
  x: number;
  y: number;
  width: number;
  height: number;
  opacityFactor: number;
  seed: number;
};

type DustParticle = {
  x: number;
  y: number;
  size: number;
  peakOpacity: number;
  opacityFactor: number;
  driftX: number;
  rise: number;
  curve: number;
  phase: number;
  repeats: 2 | 3;
  region: DustRegion['key'];
};

const staticBackground = new URL('../../../artifacts/remotion-phase-7-layer-animation/alignment-frame.png', import.meta.url).href;
const durationInFrames = 25 * 30;
const loopFrames = durationInFrames - 1;
const counts: Record<DustDensity, number> = {medium: 90, dense: 120, strong: 150};
const regions: DustRegion[] = [
  {key: 'beam', share: 0.55, x: 245, y: 190, width: 555, height: 470, opacityFactor: 1, seed: 11},
  {key: 'mid', share: 0.30, x: 565, y: 300, width: 745, height: 315, opacityFactor: 0.72, seed: 37},
  {key: 'near', share: 0.15, x: 105, y: 500, width: 470, height: 225, opacityFactor: 0.54, seed: 71},
];

const unit = (index: number, salt: number) => {
  const value = Math.sin((index + 1) * (salt * 91.731 + 17.17)) * 43758.5453;
  return value - Math.floor(value);
};

const tieredSize = (index: number) => {
  const tier = index % 100;
  const within = unit(index, 3);
  if (tier < 70) return 0.8 + within * 0.8;
  if (tier < 92) return 1.7 + within * 0.8;
  if (tier < 99) return 2.6 + within * 0.6;
  return 3.25 + within * 0.55;
};

const tieredOpacity = (index: number) => {
  const tier = (index * 37) % 100;
  const within = unit(index, 5);
  if (tier < 65) return 0.07 + within * 0.09;
  if (tier < 90) return 0.17 + within * 0.08;
  return 0.26 + within * 0.08;
};

const countForRegion = (total: number, regionIndex: number) => {
  const beamCount = Math.round(total * 0.55);
  const midCount = Math.round(total * 0.30);
  if (regionIndex === 0) return beamCount;
  if (regionIndex === 1) return midCount;
  return total - beamCount - midCount;
};

const makeDust = (density: DustDensity): DustParticle[] => regions.flatMap((region, regionIndex) =>
  Array.from({length: countForRegion(counts[density], regionIndex)}, (_, localIndex) => {
    const index = localIndex + region.seed * 101;
    const globalIndex = regions.slice(0, regionIndex).reduce((sum, _, i) => sum + countForRegion(counts[density], i), 0) + localIndex;
    return {
      x: region.x + unit(index, 1) * region.width,
      y: region.y + unit(index, 2) * region.height,
      size: tieredSize(globalIndex),
      peakOpacity: tieredOpacity(globalIndex),
      opacityFactor: region.opacityFactor * (0.82 + unit(index, 6) * 0.18),
      driftX: (unit(index, 7) - 0.5) * (region.key === 'beam' ? 24 : 18),
      rise: 8 + unit(index, 8) * 22,
      curve: (unit(index, 9) - 0.5) * 7,
      phase: Math.floor(unit(index, 10) * loopFrames),
      repeats: (index % 5 < 3 ? 2 : 3) as 2 | 3,
      region: region.key,
    };
  }),
);

const dustByDensity: Record<DustDensity, DustParticle[]> = {
  medium: makeDust('medium'),
  dense: makeDust('dense'),
  strong: makeDust('strong'),
};

const progressFor = (frame: number, particle: DustParticle) => (((frame + particle.phase) / loopFrames) * particle.repeats) % 1;

/** The approved dust system, refined only in population, scale, spatial density and staggered drift. */
export const IlluminatedDust = ({density}: {density: DustDensity}) => {
  const frame = useCurrentFrame();
  return <svg viewBox="0 0 1672 941" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} aria-label={`${density} illuminated drifting dust`}>
    <defs>
      <filter id={`p83-dust-soft-${density}`} x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="0.16" /></filter>
      <linearGradient id={`p83-beam-falloff-${density}`} x1="165" y1="125" x2="900" y2="800" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="white" stopOpacity="0.18" />
        <stop offset="18%" stopColor="white" stopOpacity="0.82" />
        <stop offset="52%" stopColor="white" stopOpacity="1" />
        <stop offset="86%" stopColor="white" stopOpacity="0.46" />
        <stop offset="100%" stopColor="white" stopOpacity="0" />
      </linearGradient>
      <mask id={`p83-dust-mask-${density}`} maskUnits="userSpaceOnUse">
        <rect width="1672" height="941" fill="black" />
        <path d="M 132 106 C 230 105 330 135 402 202 L 919 786 C 802 826 660 820 564 753 L 145 243 C 115 197 107 145 132 106 Z" fill={`url(#p83-beam-falloff-${density})`} />
        <ellipse cx="880" cy="475" rx="475" ry="205" fill="white" opacity="0.42" />
        <ellipse cx="330" cy="605" rx="270" ry="145" fill="white" opacity="0.34" />
        {/* Preserve foreground subjects and all readable/significant content. */}
        <ellipse cx="1110" cy="760" rx="190" ry="125" fill="black" />
        <ellipse cx="1095" cy="365" rx="160" ry="82" fill="black" />
        <rect x="815" y="405" width="710" height="330" rx="40" fill="black" />
        <rect x="470" y="470" width="175" height="220" rx="24" fill="black" />
        <ellipse cx="290" cy="720" rx="255" ry="135" fill="black" />
      </mask>
    </defs>
    <g mask={`url(#p83-dust-mask-${density})`}>
      {dustByDensity[density].map((particle, index) => {
        const progress = progressFor(frame, particle);
        const drift = interpolate(progress, [0, 0.24, 0.52, 0.78, 1], [0, particle.driftX * 0.42, particle.driftX, particle.driftX * -0.24, 0], {easing: Easing.inOut(Easing.cubic)});
        const rise = interpolate(progress, [0, 0.30, 0.68, 1], [0, -particle.rise * 0.32, -particle.rise, 0], {easing: Easing.inOut(Easing.cubic)});
        const arc = Math.sin(progress * Math.PI * 2) * particle.curve;
        const life = interpolate(progress, [0, 0.12, 0.34, 0.72, 0.90, 1], [0.34, 0.78, 1, 0.84, 0.55, 0.34], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
        return <circle
          key={`${particle.region}-${index}`}
          cx={particle.x + drift + arc}
          cy={particle.y + rise}
          r={particle.size / 2}
          fill={index % 5 === 0 ? '#ffe5b2' : '#fff0d0'}
          opacity={particle.peakOpacity * particle.opacityFactor * life}
          filter={`url(#p83-dust-soft-${density})`}
        />;
      })}
    </g>
  </svg>;
};

const ApprovedLight = () => <><BaseAtmosphere /><SunlightD /><ReadableSunlight /><AtmosphericScattering /></>;

export const DustDensityPreview = ({density, full}: {density: DustDensity; full: boolean}) => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}>
  <Img src={staticBackground} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
  <ApprovedLight />
  <IlluminatedDust density={density} />
  {full ? <><TinyGlints /><NaturalCoffeeSteam /></> : null}
</AbsoluteFill>;

export const DustOnlyDense = () => <AbsoluteFill style={{background: '#251a10', overflow: 'hidden'}}><IlluminatedDust density="dense" /></AbsoluteFill>;
