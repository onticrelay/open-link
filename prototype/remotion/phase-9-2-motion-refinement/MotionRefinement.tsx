import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {BaseAtmosphere} from '../../sprint-1-base-atmosphere/BaseAtmosphere';
import {SunlightD} from '../../phase-d/PhaseD';
import {AtmosphericScattering} from '../../sprint-3-atmospheric-scattering/AtmosphericScattering';
import {ReadableSunlight, TinyGlints} from '../phase-8-1-atmosphere-enhancement/AtmosphereEnhancement';
import {ClearlyVisibleDust} from '../phase-8-4-visible-dust/VisibleDust';
import {EnhancedCoffeeSteam, EnhancedOutsideAtmosphere} from '../phase-9-1-visibility-enhancement/VisibilityEnhancement';

const background = staticFile('assets/ui/background/bg.png');
const asset = (name: string) => staticFile(`assets/ui/background/animated-layers/${name}`);
const loopFrames = 25 * 30 - 1;
const fullCanvasStyle = {position: 'absolute' as const, left: 0, top: 0, width: 1672, height: 941};
const BaseBackground = () => <Img src={background} style={fullCanvasStyle} />;

const cosineEase = (progress: number) => (1 - Math.cos(Math.PI * progress)) / 2;

const asymmetricBreath = (frame: number, repeats: number, phase: number, inhaleEnd: number, holdEnd: number) => {
  const p = ((frame / loopFrames) * repeats + phase) % 1;
  if (p < inhaleEnd) return cosineEase(p / inhaleEnd);
  if (p < holdEnd) return 1;
  return 1 - cosineEase((p - holdEnd) / (1 - holdEnd));
};

export const RefinedCatBreathing = () => {
  const frame = useCurrentFrame();
  // 9 repeats = 2.78s; 7 repeats = 3.57s. Both close perfectly at frame 749.
  const counter = asymmetricBreath(frame, 9, 0.04, 0.4, 0.455);
  const basket = asymmetricBreath(frame, 7, 0.36, 0.39, 0.44);
  return <>
    <Img src={asset('cat-counter.png')} style={{...fullCanvasStyle, transformOrigin: '1103px 401px', scale: `${1 + counter * 0.013} ${1 + counter * 0.037}`, translate: `0px ${-counter * 1.48}px`}} />
    <Img src={asset('cat-basket.png')} style={{...fullCanvasStyle, transformOrigin: '1152px 811px', scale: `${1 + basket * 0.0105} ${1 + basket * 0.03}`, translate: `0px ${-basket * 0.92}px`}} />
  </>;
};

type Sway = {primary: number; secondary: number; drift: number};
const continuousSway = (frame: number, primaryFrequency: number, secondaryFrequency: number, phase: number): Sway => {
  const t = frame / loopFrames;
  const tau = Math.PI * 2;
  return {
    primary: Math.sin(tau * (primaryFrequency * t + phase)),
    secondary: Math.sin(tau * (secondaryFrequency * t + phase * 1.71 + 0.13)),
    drift: Math.sin(tau * (t + phase * 0.63 + 0.29)),
  };
};

const motion = (sway: Sway) => sway.primary * 0.76 + sway.secondary * 0.18 + sway.drift * 0.06;
const crossMotion = (sway: Sway) => sway.primary * 0.7 - sway.secondary * 0.22 + sway.drift * 0.08;

export const SmoothPlantWind = () => {
  const frame = useCurrentFrame();
  const p1 = continuousSway(frame, 4, 5, 0.05);
  const p2 = continuousSway(frame, 3, 4, 0.29);
  const p3 = continuousSway(frame, 4, 5, 0.56);
  const p4 = continuousSway(frame, 3, 2, 0.74);
  const p5 = continuousSway(frame, 4, 3, 0.91);
  const m1 = motion(p1); const m2 = motion(p2); const m3 = motion(p3); const m4 = motion(p4); const m5 = motion(p5);
  return <>
    <Img src={asset('plant-1.png')} style={{...fullCanvasStyle, transformOrigin: '1600px 925px', rotate: `${m1 * -1.01}deg`, translate: `${crossMotion(p1) * -3.5}px ${m1 * 1.08}px`, scale: `${1 + m1 * 0.005} 1`}} />
    <Img src={asset('plant-2.png')} style={{...fullCanvasStyle, transformOrigin: '329px 487px', rotate: `${m2 * 0.67}deg`, translate: `${crossMotion(p2) * 3.78}px ${m2 * 0.61}px`, scale: `${1 + m2 * 0.004} 1`}} />
    <Img src={asset('plant-3.png')} style={{...fullCanvasStyle, transformOrigin: '109px 669px', rotate: `${m3 * -1.29}deg`, translate: `${crossMotion(p3) * -2.84}px ${m3 * 0.88}px`, scale: `${1 + m3 * 0.005} 1`}} />
    <Img src={asset('plant-4.png')} style={{...fullCanvasStyle, transformOrigin: '290px 53px', rotate: `${m4 * 0.81}deg`, translate: `${crossMotion(p4) * 2.16}px ${m4 * 1.49}px`, scale: `${1 + m4 * 0.003} 1`}} />
    <Img src={asset('plant-5.png')} style={{...fullCanvasStyle, transformOrigin: '50px 510px', rotate: `${m5 * 0.95}deg`, translate: `${crossMotion(p5) * 2.97}px ${m5 * 0.74}px`, scale: `${1 + m5 * 0.004} 1`}} />
  </>;
};

const groundKeys = [0, 2.5, 5, 6.5, 9, 11.5, 14, 17, 19, 22, 25].map((seconds) => seconds === 25 ? loopFrames : seconds * 30);

export const StrongerGroundLight = () => {
  const frame = useCurrentFrame();
  const settings = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const, easing: Easing.inOut(Easing.sin)};
  const brightness = interpolate(frame, groundKeys, [1, 1, 1.13, 1.13, 1.01, 0.91, 1, 1.085, 1.085, 1.01, 1], settings);
  const contrast = interpolate(frame, groundKeys, [1, 1, 1.075, 1.075, 1.01, 0.965, 1, 1.045, 1.045, 1.005, 1], settings);
  const saturation = interpolate(frame, groundKeys, [1, 1, 1.038, 1.038, 1.005, 0.965, 1, 1.025, 1.025, 1.003, 1], settings);
  const warm = interpolate(frame, groundKeys, [0, 0, 0.15, 0.15, 0.015, 0, 0, 0.095, 0.095, 0.01, 0], settings);
  const shade = interpolate(frame, groundKeys, [0, 0, 0, 0, 0, 0.075, 0, 0, 0, 0, 0], settings);
  const mask = `url(${asset('gruond.png')})`;
  const maskStyle = {...fullCanvasStyle, WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: '1672px 941px', maskSize: '1672px 941px', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat'};
  return <>
    <Img src={asset('gruond.png')} style={{...fullCanvasStyle, filter: `brightness(${brightness}) contrast(${contrast}) saturate(${saturation})`}} />
    <div style={{...maskStyle, background: 'rgba(255, 198, 105, 1)', opacity: warm, mixBlendMode: 'screen'}} />
    <div style={{...maskStyle, background: 'rgba(75, 50, 31, 1)', opacity: shade, mixBlendMode: 'multiply'}} />
  </>;
};

const ApprovedAtmosphere = () => <><BaseAtmosphere /><SunlightD /><ReadableSunlight /><AtmosphericScattering /></>;
const isolate = (layer: React.ReactNode) => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}><BaseBackground />{layer}</AbsoluteFill>;

export const CatStrongerFaster = () => isolate(<RefinedCatBreathing />);
export const GroundStrongerLight = () => isolate(<StrongerGroundLight />);
export const PlantsSmoothMotion = () => isolate(<SmoothPlantWind />);

export const FullMotionRefinementPreview = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}>
  <BaseBackground />
  <EnhancedOutsideAtmosphere />
  <StrongerGroundLight />
  <ApprovedAtmosphere />
  <SmoothPlantWind />
  <RefinedCatBreathing />
  <ClearlyVisibleDust />
  <TinyGlints />
  <EnhancedCoffeeSteam />
</AbsoluteFill>;
