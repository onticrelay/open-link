import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, useCurrentFrame} from 'remotion';
import {BaseAtmosphere} from '../../sprint-1-base-atmosphere/BaseAtmosphere';
import {SunlightD} from '../../phase-d/PhaseD';
import {AtmosphericScattering} from '../../sprint-3-atmospheric-scattering/AtmosphericScattering';
import {NaturalCoffeeSteam, ReadableSunlight, TinyGlints} from '../phase-8-1-atmosphere-enhancement/AtmosphereEnhancement';
import {ClearlyVisibleDust} from '../phase-8-4-visible-dust/VisibleDust';

const staticBackground = new URL('../../../artifacts/remotion-phase-7-layer-animation/alignment-frame.png', import.meta.url).href;
const loopFrames = 25 * 30 - 1;

const eventLevel = (frame: number) => interpolate(frame, [0, 7.5 * 30, 9.5 * 30, 11 * 30, 13.5 * 30, loopFrames], [0, 0, 1, 1, 0, 0], {
  extrapolateLeft: 'clamp',
  extrapolateRight: 'clamp',
  easing: Easing.inOut(Easing.cubic),
});

const cyclic = (frame: number, repeats: number, phase: number, values: readonly number[]) => {
  const progress = ((((frame / loopFrames) * repeats) + phase) % 1) * 100;
  return interpolate(progress, [0, 16, 38, 61, 83, 100], values, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
};

const shadowShapes = <>
  <ellipse cx="655" cy="484" rx="102" ry="31" />
  <ellipse cx="714" cy="529" rx="78" ry="25" />
  <ellipse cx="760" cy="583" rx="112" ry="34" />
  <ellipse cx="593" cy="559" rx="63" ry="23" />
  <ellipse cx="710" cy="665" rx="125" ry="34" />
  <ellipse cx="577" cy="717" rx="92" ry="30" />
  <ellipse cx="815" cy="743" rx="128" ry="36" />
  <ellipse cx="475" cy="788" rx="112" ry="32" />
  <path d="M518 518 C584 476 642 496 683 550 C620 567 567 558 518 518Z" />
  <path d="M610 638 C679 593 753 611 793 668 C722 690 657 679 610 638Z" />
  <path d="M429 720 C493 681 562 699 598 751 C535 770 474 758 429 720Z" />
</>;

/** Two independently phased, internally distorted shadow fields clipped to existing lit surfaces. */
export const MovingLeafShadows = ({maskPreview = false}: {maskPreview?: boolean}) => {
  const frame = useCurrentFrame();
  const mainX = cyclic(frame, 3, 0, [0, 3, 8, 5, -2, 0]);
  const mainY = cyclic(frame, 3, 0, [0, -1, 3, 5, 2, 0]);
  const mainRotate = cyclic(frame, 3, 0, [-0.25, 0.05, 0.55, 0.18, -0.4, -0.25]);
  const mainScale = cyclic(frame, 3, 0, [1, 1.006, 1.015, 1.011, 1.003, 1]);
  const mainOpacity = cyclic(frame, 3, 0, [0.064, 0.078, 0.105, 0.089, 0.058, 0.064]);
  const auxX = cyclic(frame, 2, 0.37, [0, -2, 5, 7, 3, 0]);
  const auxY = cyclic(frame, 2, 0.37, [0, 1, 3, 2, -1, 0]);
  const auxOpacity = cyclic(frame, 2, 0.37, [0.029, 0.038, 0.056, 0.047, 0.026, 0.029]);
  const turbulence = cyclic(frame, 3, 0.13, [0.012, 0.014, 0.011, 0.015, 0.013, 0.012]);
  const displacement = cyclic(frame, 3, 0.13, [12, 18, 10, 22, 15, 12]);

  return <svg viewBox="0 0 1672 941" style={{position: 'absolute', inset: 0, width: '100%', height: '100%', mixBlendMode: maskPreview ? 'normal' : 'multiply'}} aria-label="moving leaf shadow overlay">
    <defs>
      <clipPath id="p85-counter-clip"><path d="M664 421 L852 421 L812 676 L670 668 Z" /></clipPath>
      <clipPath id="p85-floor-clip"><path d="M374 624 C525 568 702 584 934 716 L934 862 C724 905 516 897 348 811 Z" /></clipPath>
      <linearGradient id="p85-counter-feather" x1="650" y1="430" x2="820" y2="675" gradientUnits="userSpaceOnUse"><stop stopColor="white" stopOpacity="0" /><stop offset="22%" stopColor="white" stopOpacity="0.82" /><stop offset="78%" stopColor="white" stopOpacity="0.7" /><stop offset="100%" stopColor="white" stopOpacity="0" /></linearGradient>
      <radialGradient id="p85-floor-feather"><stop offset="0%" stopColor="white" /><stop offset="72%" stopColor="white" stopOpacity="0.78" /><stop offset="100%" stopColor="white" stopOpacity="0" /></radialGradient>
      <mask id="p85-shadow-feather"><rect width="1672" height="941" fill="black" /><path d="M664 421 L852 421 L812 676 L670 668 Z" fill="url(#p85-counter-feather)" /><ellipse cx="650" cy="735" rx="330" ry="180" fill="url(#p85-floor-feather)" /></mask>
      <filter id="p85-main-soft" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency={turbulence} numOctaves="2" seed="85" result="noise" /><feDisplacementMap in="SourceGraphic" in2="noise" scale={displacement} xChannelSelector="R" yChannelSelector="G" /><feGaussianBlur stdDeviation="27" /></filter>
      <filter id="p85-aux-soft" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.009" numOctaves="2" seed="185" result="noise" /><feDisplacementMap in="SourceGraphic" in2="noise" scale="14" /><feGaussianBlur stdDeviation="42" /></filter>
    </defs>
    {maskPreview ? <><rect width="1672" height="941" fill="#111" /><path d="M664 421 L852 421 L812 676 L670 668 Z" fill="#eee" /><path d="M374 624 C525 568 702 584 934 716 L934 862 C724 905 516 897 348 811 Z" fill="#aaa" /></> : <g mask="url(#p85-shadow-feather)">
      <g clipPath="url(#p85-counter-clip)"><g fill="#3a3029" opacity={mainOpacity} transform={`translate(${mainX} ${mainY}) rotate(${mainRotate} 710 550) translate(710 550) scale(${mainScale}) translate(-710 -550)`} filter="url(#p85-main-soft)">{shadowShapes}</g></g>
      <g clipPath="url(#p85-floor-clip)"><g fill="#382f2a" opacity={mainOpacity} transform={`translate(${mainX} ${mainY}) rotate(${mainRotate} 650 725) translate(650 725) scale(${mainScale}) translate(-650 -725)`} filter="url(#p85-main-soft)">{shadowShapes}</g></g>
      <g clipPath="url(#p85-counter-clip)"><g fill="#493b32" opacity={auxOpacity} transform={`translate(${auxX + 18} ${auxY - 7}) rotate(${-mainRotate * 0.55} 720 560)`} filter="url(#p85-aux-soft)">{shadowShapes}</g></g>
      <g clipPath="url(#p85-floor-clip)"><g fill="#493b32" opacity={auxOpacity} transform={`translate(${auxX - 24} ${auxY + 13}) rotate(${-mainRotate * 0.55} 650 725)`} filter="url(#p85-aux-soft)">{shadowShapes}</g></g>
    </g>}
  </svg>;
};

/** Local-only response to the single 7.5–13.5s sunlight event. */
export const SunlightEventResponse = ({preview = false}: {preview?: boolean}) => {
  const frame = useCurrentFrame();
  const level = preview ? 1 : eventLevel(frame);
  return <>
    <AbsoluteFill style={{opacity: level * 0.22, clipPath: 'polygon(7% 9%, 25% 18%, 58% 84%, 31% 88%)'}}><SunlightD /><ReadableSunlight /></AbsoluteFill>
    <AbsoluteFill style={{opacity: level * 0.15, clipPath: 'polygon(7% 9%, 31% 17%, 66% 86%, 25% 91%)'}}><AtmosphericScattering /></AbsoluteFill>
    <svg viewBox="0 0 1672 941" style={{position: 'absolute', inset: 0, width: '100%', height: '100%', mixBlendMode: 'screen'}} aria-label="localized sunlight event surface response">
      <defs>
        <filter id="p85-event-soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="36" /></filter>
        <linearGradient id="p85-event-warm" x1="430" y1="430" x2="900" y2="850" gradientUnits="userSpaceOnUse"><stop stopColor="#fff4c9" stopOpacity="0.45" /><stop offset="68%" stopColor="#ffd78e" stopOpacity="0.72" /><stop offset="100%" stopColor="#ffd78e" stopOpacity="0" /></linearGradient>
        <mask id="p85-event-mask"><rect width="1672" height="941" fill="black" /><path d="M650 420 L856 420 L812 675 L674 668 Z" fill="white" /><path d="M390 620 C548 570 735 604 932 716 L920 851 C726 893 526 882 363 805 Z" fill="white" /></mask>
      </defs>
      <g mask="url(#p85-event-mask)" opacity={level * 0.085} filter="url(#p85-event-soft)"><path d="M610 390 L918 390 L940 872 L335 872 Z" fill="url(#p85-event-warm)" /></g>
    </svg>
  </>;
};

const ApprovedAtmosphere = () => <><BaseAtmosphere /><SunlightD /><ReadableSunlight /><AtmosphericScattering /></>;

const BeamDustEventResponse = () => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{opacity: eventLevel(frame) * 0.18, clipPath: 'polygon(8% 10%, 27% 18%, 58% 84%, 31% 88%)'}}><ClearlyVisibleDust /></AbsoluteFill>;
};

export const FullPreview = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}>
  <Img src={staticBackground} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
  <ApprovedAtmosphere />
  <SunlightEventResponse />
  <MovingLeafShadows />
  <ClearlyVisibleDust />
  <BeamDustEventResponse />
  <TinyGlints />
  <NaturalCoffeeSteam />
</AbsoluteFill>;

export const LeafShadowOnly = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}><Img src={staticBackground} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} /><MovingLeafShadows /></AbsoluteFill>;

export const SunlightEventOnly = () => <AbsoluteFill style={{background: '#3b210d', overflow: 'hidden'}}><Img src={staticBackground} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} /><ApprovedAtmosphere /><SunlightEventResponse /><ClearlyVisibleDust /><BeamDustEventResponse /></AbsoluteFill>;

export const LeafShadowMaskPreview = () => <AbsoluteFill style={{background: '#111'}}><MovingLeafShadows maskPreview /></AbsoluteFill>;

export const SunlightEventResponsePreview = () => <AbsoluteFill style={{background: '#18110b'}}><SunlightEventResponse preview /></AbsoluteFill>;
