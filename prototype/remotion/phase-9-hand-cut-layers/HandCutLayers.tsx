import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {BaseAtmosphere} from '../../sprint-1-base-atmosphere/BaseAtmosphere';
import {SunlightD} from '../../phase-d/PhaseD';
import {AtmosphericScattering} from '../../sprint-3-atmospheric-scattering/AtmosphericScattering';
import {NaturalCoffeeSteam, ReadableSunlight, TinyGlints} from '../phase-8-1-atmosphere-enhancement/AtmosphereEnhancement';
import {ClearlyVisibleDust} from '../phase-8-4-visible-dust/VisibleDust';

const asset = (name: string) => staticFile(`assets/ui/background/animated-layers/${name}`);
const background = staticFile('assets/ui/background/bg.png');
const loopFrames = 25 * 30 - 1;

const fullCanvasStyle = {position: 'absolute' as const, left: 0, top: 0, width: 1672, height: 941};

const irregularCycle = (frame: number, repeats: number, phase: number, values: readonly number[]) => interpolate(((((frame / loopFrames) * repeats) + phase) % 1) * 100, [0, 18, 43, 58, 79, 100], values, {
  extrapolateLeft: 'clamp',
  extrapolateRight: 'clamp',
  easing: Easing.inOut(Easing.cubic),
});

const BaseBackground = () => <Img src={background} style={fullCanvasStyle} />;

const StaticHandCutLayers = () => <>
  <Img src={asset('outside.png')} style={fullCanvasStyle} />
  <Img src={asset('gruond.png')} style={fullCanvasStyle} />
  <Img src={asset('plant-1.png')} style={fullCanvasStyle} />
  <Img src={asset('plant-2.png')} style={fullCanvasStyle} />
  <Img src={asset('plant-3.png')} style={fullCanvasStyle} />
  <Img src={asset('plant-4.png')} style={fullCanvasStyle} />
  <Img src={asset('plant-5.png')} style={fullCanvasStyle} />
  <Img src={asset('cat-counter.png')} style={fullCanvasStyle} />
  <Img src={asset('cat-basket.png')} style={fullCanvasStyle} />
</>;

export const StaticAlignment = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}><BaseBackground /><StaticHandCutLayers /></AbsoluteFill>;

export const CatBreathing = () => {
  const frame = useCurrentFrame();
  const counterBreath = irregularCycle(frame, 6, 0, [0, 0.42, 1, 0.86, 0.28, 0]);
  const basketBreath = irregularCycle(frame, 6, 0.31, [0, 0.34, 1, 0.78, 0.22, 0]);
  return <>
    <Img src={asset('cat-counter.png')} style={{...fullCanvasStyle, transformOrigin: '1103px 401px', scale: `${1 + counterBreath * 0.007} ${1 + counterBreath * 0.018}`, translate: `0px ${-counterBreath * 0.8}px`}} />
    <Img src={asset('cat-basket.png')} style={{...fullCanvasStyle, transformOrigin: '1152px 811px', scale: `${1 + basketBreath * 0.005} ${1 + basketBreath * 0.014}`, translate: `0px ${-basketBreath * 0.45}px`}} />
  </>;
};

export const PlantWind = () => {
  const frame = useCurrentFrame();
  const p1 = irregularCycle(frame, 3, 0.04, [0, 0.38, 1, 0.76, -0.22, 0]);
  const p2 = irregularCycle(frame, 3, 0.27, [0, 0.22, 1, 0.66, -0.16, 0]);
  const p3 = irregularCycle(frame, 4, 0.53, [0, 0.48, 1, 0.61, -0.28, 0]);
  const p4 = irregularCycle(frame, 3, 0.72, [0, 0.31, 1, 0.84, -0.12, 0]);
  const p5 = irregularCycle(frame, 3, 0.89, [0, 0.44, 1, 0.69, -0.24, 0]);
  return <>
    <Img src={asset('plant-1.png')} style={{...fullCanvasStyle, transformOrigin: '1600px 925px', rotate: `${p1 * -0.72}deg`, translate: `${p1 * -2.6}px ${Math.abs(p1) * 0.8}px`, scale: `${1 + Math.abs(p1) * 0.004} 1`}} />
    <Img src={asset('plant-2.png')} style={{...fullCanvasStyle, transformOrigin: '329px 487px', rotate: `${p2 * 0.48}deg`, translate: `${p2 * 2.8}px ${Math.abs(p2) * 0.45}px`, scale: `${1 + Math.abs(p2) * 0.003} 1`}} />
    <Img src={asset('plant-3.png')} style={{...fullCanvasStyle, transformOrigin: '109px 669px', rotate: `${p3 * -0.92}deg`, translate: `${p3 * -2.1}px ${Math.abs(p3) * 0.65}px`, scale: `${1 + Math.abs(p3) * 0.004} 1`}} />
    <Img src={asset('plant-4.png')} style={{...fullCanvasStyle, transformOrigin: '290px 53px', rotate: `${p4 * 0.58}deg`, translate: `${p4 * 1.6}px ${Math.abs(p4) * 1.1}px`, scale: `${1 + Math.abs(p4) * 0.002} 1`}} />
    <Img src={asset('plant-5.png')} style={{...fullCanvasStyle, transformOrigin: '50px 510px', rotate: `${p5 * 0.68}deg`, translate: `${p5 * 2.2}px ${Math.abs(p5) * 0.55}px`, scale: `${1 + Math.abs(p5) * 0.003} 1`}} />
  </>;
};

export const GroundLightVariation = () => {
  const frame = useCurrentFrame();
  const brightness = interpolate(frame, [0, 5 * 30, 8 * 30, 12 * 30, 16 * 30, 21 * 30, loopFrames], [1, 1, 1.045, 1.005, 0.975, 1, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const contrast = interpolate(frame, [0, 5 * 30, 8 * 30, 12 * 30, 16 * 30, 21 * 30, loopFrames], [1, 1, 1.018, 1.004, 0.982, 1, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const saturation = interpolate(frame, [0, 8 * 30, 16 * 30, loopFrames], [1, 1.015, 0.985, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  return <Img src={asset('gruond.png')} style={{...fullCanvasStyle, filter: `brightness(${brightness}) contrast(${contrast}) saturate(${saturation})`}} />;
};

export const OutsideAtmosphereVariation = () => {
  const frame = useCurrentFrame();
  const hue = irregularCycle(frame, 2, 0, [-1.5, 0.5, 2.2, -0.6, 1.1, -1.5]);
  const saturation = irregularCycle(frame, 2, 0, [0.985, 1, 1.025, 0.995, 1.012, 0.985]);
  const brightness = irregularCycle(frame, 2, 0, [0.995, 1.015, 1.035, 1.005, 0.985, 0.995]);
  return <Img src={asset('outside.png')} style={{...fullCanvasStyle, filter: `hue-rotate(${hue}deg) saturate(${saturation}) brightness(${brightness})`}} />;
};

const ApprovedAtmosphere = () => <><BaseAtmosphere /><SunlightD /><ReadableSunlight /><AtmosphericScattering /></>;

export const CatBreathingOnly = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}><BaseBackground /><CatBreathing /></AbsoluteFill>;

export const PlantWindOnly = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}><BaseBackground /><PlantWind /></AbsoluteFill>;

export const GroundLightOnly = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}><BaseBackground /><GroundLightVariation /></AbsoluteFill>;

export const OutsideAtmosphereOnly = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}><BaseBackground /><OutsideAtmosphereVariation /></AbsoluteFill>;

export const FullHandCutAnimationPreview = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}>
  <BaseBackground />
  <OutsideAtmosphereVariation />
  <GroundLightVariation />
  <ApprovedAtmosphere />
  <PlantWind />
  <CatBreathing />
  <ClearlyVisibleDust />
  <TinyGlints />
  <NaturalCoffeeSteam />
</AbsoluteFill>;
