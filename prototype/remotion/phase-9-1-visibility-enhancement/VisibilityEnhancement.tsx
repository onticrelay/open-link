import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {BaseAtmosphere} from '../../sprint-1-base-atmosphere/BaseAtmosphere';
import {SunlightD} from '../../phase-d/PhaseD';
import {AtmosphericScattering} from '../../sprint-3-atmospheric-scattering/AtmosphericScattering';
import {ReadableSunlight, TinyGlints} from '../phase-8-1-atmosphere-enhancement/AtmosphereEnhancement';
import {ClearlyVisibleDust} from '../phase-8-4-visible-dust/VisibleDust';

const asset = (name: string) => staticFile(`assets/ui/background/animated-layers/${name}`);
const background = staticFile('assets/ui/background/bg.png');
const loopFrames = 25 * 30 - 1;
const fullCanvasStyle = {position: 'absolute' as const, left: 0, top: 0, width: 1672, height: 941};
const fullSvgStyle = {...fullCanvasStyle, pointerEvents: 'none' as const};

const cycle = (frame: number, repeats: number, phase: number, stops: readonly number[], values: readonly number[]) => interpolate(
  (((frame / loopFrames) * repeats + phase) % 1) * 100,
  stops,
  values,
  {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)},
);

const BaseBackground = () => <Img src={background} style={fullCanvasStyle} />;

export const EnhancedCatBreathing = () => {
  const frame = useCurrentFrame();
  // Faster inhale, held chest, then a deliberately longer exhale.
  const counter = cycle(frame, 7, 0.03, [0, 13, 33, 45, 76, 100], [0, 0.48, 1, 0.96, 0.27, 0]);
  const basket = cycle(frame, 6, 0.37, [0, 15, 36, 50, 80, 100], [0, 0.42, 1, 0.91, 0.22, 0]);
  return <>
    <Img src={asset('cat-counter.png')} style={{...fullCanvasStyle, transformOrigin: '1103px 401px', scale: `${1 + counter * 0.009} ${1 + counter * 0.0243}`, translate: `0px ${-counter * 1.05}px`}} />
    <Img src={asset('cat-basket.png')} style={{...fullCanvasStyle, transformOrigin: '1152px 811px', scale: `${1 + basket * 0.0065} ${1 + basket * 0.0189}`, translate: `0px ${-basket * 0.6}px`}} />
  </>;
};

export const EnhancedPlantWind = () => {
  const frame = useCurrentFrame();
  // Integer repeat counts guarantee a seamless 25-second master loop. Their
  // effective cycles are 6.25s and 8.33s, close to the requested target rhythms.
  const p1 = cycle(frame, 4, 0.05, [0, 24, 39, 51, 72, 88, 100], [0, 0.12, 1, 0.94, 0.18, -0.19, 0]);
  const p2 = cycle(frame, 3, 0.29, [0, 20, 36, 55, 73, 91, 100], [0, 0.08, 1, 0.82, 0.16, -0.14, 0]);
  const p3 = cycle(frame, 4, 0.56, [0, 27, 38, 48, 69, 86, 100], [0, 0.18, 1, 0.9, 0.1, -0.25, 0]);
  const p4 = cycle(frame, 3, 0.74, [0, 18, 42, 59, 78, 92, 100], [0, 0.07, 1, 0.89, 0.2, -0.1, 0]);
  const p5 = cycle(frame, 3, 0.91, [0, 25, 41, 54, 71, 87, 100], [0, 0.14, 1, 0.84, 0.13, -0.2, 0]);
  return <>
    <Img src={asset('plant-1.png')} style={{...fullCanvasStyle, transformOrigin: '1600px 925px', rotate: `${p1 * -1.01}deg`, translate: `${p1 * -3.5}px ${Math.abs(p1) * 1.08}px`, scale: `${1 + Math.abs(p1) * 0.005} 1`}} />
    <Img src={asset('plant-2.png')} style={{...fullCanvasStyle, transformOrigin: '329px 487px', rotate: `${p2 * 0.67}deg`, translate: `${p2 * 3.78}px ${Math.abs(p2) * 0.61}px`, scale: `${1 + Math.abs(p2) * 0.004} 1`}} />
    <Img src={asset('plant-3.png')} style={{...fullCanvasStyle, transformOrigin: '109px 669px', rotate: `${p3 * -1.29}deg`, translate: `${p3 * -2.84}px ${Math.abs(p3) * 0.88}px`, scale: `${1 + Math.abs(p3) * 0.005} 1`}} />
    <Img src={asset('plant-4.png')} style={{...fullCanvasStyle, transformOrigin: '290px 53px', rotate: `${p4 * 0.81}deg`, translate: `${p4 * 2.16}px ${Math.abs(p4) * 1.49}px`, scale: `${1 + Math.abs(p4) * 0.003} 1`}} />
    <Img src={asset('plant-5.png')} style={{...fullCanvasStyle, transformOrigin: '50px 510px', rotate: `${p5 * 0.95}deg`, translate: `${p5 * 2.97}px ${Math.abs(p5) * 0.74}px`, scale: `${1 + Math.abs(p5) * 0.004} 1`}} />
  </>;
};

export const EnhancedGroundLight = () => {
  const frame = useCurrentFrame();
  const keys = [0, 5 * 30, 8 * 30, 12 * 30, 16 * 30, 21 * 30, loopFrames];
  const brightness = interpolate(frame, keys, [1, 1, 1.056, 1.006, 0.969, 1, 1], {easing: Easing.inOut(Easing.cubic)});
  const contrast = interpolate(frame, keys, [1, 1, 1.023, 1.005, 0.978, 1, 1], {easing: Easing.inOut(Easing.cubic)});
  const saturation = interpolate(frame, [0, 8 * 30, 16 * 30, loopFrames], [1, 1.018, 0.982, 1], {easing: Easing.inOut(Easing.cubic)});
  return <Img src={asset('gruond.png')} style={{...fullCanvasStyle, filter: `brightness(${brightness}) contrast(${contrast}) saturate(${saturation})`}} />;
};

export const EnhancedOutsideAtmosphere = () => {
  const frame = useCurrentFrame();
  const stops = [0, 18, 43, 58, 79, 100];
  const hue = cycle(frame, 2, 0, stops, [-1.5, 0.5, 2.2, -0.6, 1.1, -1.5]);
  const saturation = cycle(frame, 2, 0, stops, [0.983, 1, 1.029, 0.994, 1.014, 0.983]);
  const brightness = cycle(frame, 2, 0, stops, [0.994, 1.018, 1.042, 1.006, 0.982, 0.994]);
  return <Img src={asset('outside.png')} style={{...fullCanvasStyle, filter: `hue-rotate(${hue}deg) saturate(${saturation}) brightness(${brightness})`}} />;
};

const steamRibbons = [
  {path: 'M 248 724 C 230 704 273 686 248 663 C 222 640 281 617 254 588', phase: 0, repeats: 6, direction: 1},
  {path: 'M 256 724 C 282 704 235 683 264 659 C 291 635 237 610 274 581', phase: 0.21, repeats: 7, direction: -1},
  {path: 'M 266 724 C 239 700 291 680 262 652 C 238 627 293 605 262 576', phase: 0.47, repeats: 6, direction: -1},
  {path: 'M 275 724 C 301 701 250 678 282 651 C 310 627 256 602 292 574', phase: 0.69, repeats: 7, direction: 1},
] as const;

export const EnhancedCoffeeSteam = () => {
  const frame = useCurrentFrame();
  return <svg viewBox="0 0 1672 941" style={fullSvgStyle} aria-label="enhanced natural rising coffee vapor"><defs>
    <linearGradient id="p91-steam-alpha" x1="0" y1="724" x2="0" y2="555" gradientUnits="userSpaceOnUse"><stop offset="0%" stopColor="#fff1d7" stopOpacity="0.94" /><stop offset="34%" stopColor="#fff1d7" stopOpacity="0.62" /><stop offset="68%" stopColor="#fff1d7" stopOpacity="0.2" /><stop offset="100%" stopColor="#fff1d7" stopOpacity="0" /></linearGradient>
    {steamRibbons.map((ribbon, index) => {
      const p = (((frame / loopFrames) * ribbon.repeats) + ribbon.phase) % 1;
      const blur = interpolate(p, [0, 0.42, 0.72, 1], [0.75, 1.8, 3.4, 5.4]);
      return <filter id={`p91-steam-${index}`} key={ribbon.path} x="-90%" y="-55%" width="280%" height="210%"><feGaussianBlur stdDeviation={blur} /></filter>;
    })}
  </defs>{steamRibbons.flatMap((ribbon, index) => {
    const p = (((frame / loopFrames) * ribbon.repeats) + ribbon.phase) % 1;
    const rise = interpolate(p, [0, 0.2, 0.68, 1], [0, -5, -25, -39]);
    const drift = interpolate(p, [0, 0.24, 0.54, 0.78, 1], [0, ribbon.direction * 5.2, ribbon.direction * -7.8, ribbon.direction * 4.5, ribbon.direction * -2.8], {easing: Easing.inOut(Easing.sin)});
    const expansion = interpolate(p, [0, 0.4, 0.72, 1], [1, 1.2, 1.39, 1.49]);
    const opacity = interpolate(p, [0, 0.1, 0.55, 0.82, 1], [0.18, 0.28, 0.17, 0.07, 0], {easing: Easing.inOut(Easing.cubic)});
    const transform = `translate(${drift} ${rise}) translate(262 724) scale(${expansion} 1) translate(-262 -724)`;
    const branchOpacity = opacity * interpolate(p, [0, 0.38, 0.58, 0.9, 1], [0, 0, 0.42, 0.2, 0]);
    return [
      <path key={`${index}-main`} d={ribbon.path} fill="none" stroke="url(#p91-steam-alpha)" strokeWidth="7.8" strokeLinecap="round" opacity={opacity} transform={transform} filter={`url(#p91-steam-${index})`} />,
      <path key={`${index}-branch`} d={ribbon.path} fill="none" stroke="url(#p91-steam-alpha)" strokeWidth="4.4" strokeLinecap="round" opacity={branchOpacity} transform={`${transform} translate(${ribbon.direction * 10} -7) scale(0.96 1.04)`} filter={`url(#p91-steam-${index})`} />,
    ];
  })}</svg>;
};

const ApprovedAtmosphere = () => <><BaseAtmosphere /><SunlightD /><ReadableSunlight /><AtmosphericScattering /></>;
const isolate = (layer: React.ReactNode) => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}><BaseBackground />{layer}</AbsoluteFill>;

export const SteamOnly = () => isolate(<EnhancedCoffeeSteam />);
export const CatOnly = () => isolate(<EnhancedCatBreathing />);
export const PlantOnly = () => isolate(<EnhancedPlantWind />);
export const GroundOnly = () => isolate(<EnhancedGroundLight />);
export const OutsideOnly = () => isolate(<EnhancedOutsideAtmosphere />);

export const VisibilityEnhancedPreview = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}>
  <BaseBackground />
  <EnhancedOutsideAtmosphere />
  <EnhancedGroundLight />
  <ApprovedAtmosphere />
  <EnhancedPlantWind />
  <EnhancedCatBreathing />
  <ClearlyVisibleDust />
  <TinyGlints />
  <EnhancedCoffeeSteam />
</AbsoluteFill>;
