import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

type Variant = 'standard' | 'tall';

const LOOP_SECONDS = 25;
// Development-only sunlight-mask guide. It is enabled only for a still check,
// then disabled before any encoded preview is produced.
const SUNLIGHT_DEBUG = false;
const full = (width: number, height: number) => ({position: 'absolute' as const, inset: 0, width, height});
const smooth = (value: number) => (1 - Math.cos(Math.PI * value)) / 2;
const cycle = (frame: number, fps: number, repeats: number, phase: number, points: readonly number[]) => {
  const progress = (((frame / (fps * LOOP_SECONDS)) * repeats) + phase) % 1;
  return interpolate(progress, [0, .18, .43, .58, .79, 1], points, {easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
};
const organicLight = (frame: number, fps: number) => interpolate(
  frame,
  [0, .3, 1.05, 1.42, 2.75, 3.7, 5, 6.5, 8.3, 10.1, 12.5, 14.3, 16.8, 18.5, 20.3, 22.1, 23.7, 25].map((seconds) => seconds * fps),
  [1.35, 1.62, 2.20, 2.30, 1.50, 1.42, 1.84, 1.48, 2.00, 1.30, 1.54, 2.08, 1.47, 1.22, 1.76, 2.02, 1.56, 1.35],
  {easing: Easing.inOut(Easing.sin), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
);
const breath = (frame: number, fps: number, phase: number) => {
  const progress = (((frame / (fps * LOOP_SECONDS)) * 7) + phase) % 1;
  if (progress < .26) return smooth(progress / .26);
  if (progress < .34) return 1;
  if (progress < .78) return 1 - smooth((progress - .34) / .44);
  return 0;
};
const catBreath = (frame: number, fps: number) => interpolate(
  frame,
  [0, .3, 1.05, 1.25, 2.65, 3.25, 3.7, 4.25, 5.0, 6.1, 6.28, 8.32, 8.8, 9.45, 10.4, 10.62, 12.7, 13.2, 14.1, 15.2, 15.42, 17.5, 18, 18.8, 19.9, 20.13, 22.15, 22.6, 23.4, 24.45, 24.65, 25].map((seconds) => seconds * fps),
  [0, .25, 1, 1, .2, 0, 0, 0, .28, 1, 1, 0, 0, .36, 1, 1, 0, 0, .3, 1, 1, 0, 0, .35, 1, 1, 0, 0, .31, 1, 1, 0],
  {easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
);
const lampBreath = (frame: number, fps: number) => interpolate(
  frame,
  [0, 1.1, 2.8, 3.2, 5.9, 6.5, 8.1, 9.5, 9.9, 12.1, 12.8, 14.6, 15, 17.3, 18, 20.2, 20.7, 22.8, 23.4, 25].map((seconds) => seconds * fps),
  [.56, .72, 1, 1, .64, .58, .76, .98, .96, .61, .56, .81, 1, .66, .59, .79, .99, .67, .58, .56],
  {easing: Easing.inOut(Easing.sin), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
);
// Leaf motion deliberately has long rests. Each compact event has a quick
// angular nudge, a short settle, then a restrained rebound; no translation or
// scale is introduced, so the source-space attachment pivot stays fixed.
const leafMicroEvent = (frame: number, fps: number, repeats: number, phase: number) => {
  const progress = (((frame / (fps * LOOP_SECONDS)) * repeats) + phase) % 1;
  return interpolate(
    progress,
    [0, .12, .20, .31, .42, .51, .62, .76, 1],
    [0, 0, .96, 1, .16, -.30, .07, 0, 0],
    {easing: Easing.bezier(.22, .82, .28, 1), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
};

// Every leaf export preserves the full portrait canvas.  Anchors therefore use
// source-space attachment points rather than generic canvas percentages; this
// keeps the root visually fixed and limits motion to a small tip sway.
const leafConfig = {
  standard: [
    {origin: '100% 98%', phase: .95, rotate: .51, repeats: 6},
    {origin: '52% 41%', phase: .02, rotate: -1.90, repeats: 7},
    {origin: '47% 43%', phase: .67, rotate: .98, repeats: 8},
    {origin: '30% 50%', phase: .74, rotate: -1.60, repeats: 6},
    {origin: '6% 67%', phase: .45, rotate: .64, repeats: 7},
    {origin: '0% 3.5%', phase: .19, rotate: -.32, repeats: 5},
    {origin: '28% 52%', phase: .86, rotate: .88, repeats: 7},
  ],
  tall: [
    {origin: '5% 67%', phase: .02, rotate: 1.86, repeats: 7},
    {origin: '45% 44%', phase: .76, rotate: -1.32, repeats: 6},
    {origin: '53% 44%', phase: .66, rotate: 1.72, repeats: 8},
    {origin: '30% 49%', phase: .88, rotate: -1.47, repeats: 7},
    {origin: '0% 17%', phase: .47, rotate: .32, repeats: 5},
  ],
} as const;

type ParticleKind = 'dust' | 'glow' | 'firefly';
type AmbientParticle = {kind: ParticleKind; phase: number; cycles: number; size: number; peak: number; driftX: number; driftY: number; wobble: number; seed: number};
const unit = (seed: number, salt: number) => {
  const value = Math.sin((seed + 1) * (salt * 71.931 + 29.17)) * 43758.5453;
  return value - Math.floor(value);
};
// Deterministic seeded particles retain the natural, individual wandering of
// the approved landscape treatment while remaining stable between renders.
const ambientParticles: readonly AmbientParticle[] = Array.from({length: 52}, (_, index) => {
  // Twelve independent fireflies make the phone crop read as alive from the
  // loop boundary without turning the field into a busy particle stream.
  const kind: ParticleKind = index < 18 ? 'dust' : index < 40 ? 'glow' : 'firefly';
  const seed = index + 31;
  return {
    kind,
    seed,
    phase: unit(seed, 1),
    cycles: kind === 'firefly' ? 2 + index % 3 : 3 + index % 3,
    size: kind === 'dust' ? 1.05 + unit(seed, 2) * 1.05 : kind === 'glow' ? 2.35 + unit(seed, 2) * 1.65 : 3 + unit(seed, 2) * 1.2,
    peak: kind === 'dust' ? .16 + unit(seed, 3) * .13 : kind === 'glow' ? .34 + unit(seed, 3) * .18 : .60 + unit(seed, 3) * .16,
    driftX: kind === 'dust' ? 3.5 + unit(seed, 4) * 5.5 : kind === 'glow' ? 5.5 + unit(seed, 4) * 9.5 : 8 + unit(seed, 4) * 13,
    driftY: kind === 'dust' ? 2.6 + unit(seed, 5) * 4.5 : kind === 'glow' ? 4.2 + unit(seed, 5) * 7.5 : 5.5 + unit(seed, 5) * 10,
    wobble: kind === 'dust' ? .8 + unit(seed, 6) * 1.4 : kind === 'glow' ? 1.5 + unit(seed, 6) * 2.4 : 2.1 + unit(seed, 6) * 3,
  };
});

const AmbientParticles = ({variant, frame, fps}: {variant: Variant; frame: number; fps: number}) => <>
  {ambientParticles.map((particle, index) => {
    const elapsed = (frame / (fps * LOOP_SECONDS)) * particle.cycles + particle.phase;
    const generation = Math.floor(elapsed) % particle.cycles;
    const age = elapsed - Math.floor(elapsed);
    // Candidate E: keep D's constrained paths and lifecycle, but complete the
    // small wander earlier. This makes the drift ~20% more readable before the
    // mote settles again instead of turning the field back into a particle stream.
    const motionAge = Math.min(1, age * (particle.kind === 'firefly' ? 1.45 : 1.2));
    // Positions are resolved inside the single fixed window-to-floor shaft.
    // Only this placement changes for Candidate H; all lifecycle and motion
    // values below remain the Candidate F behaviour.
    const shaftT = unit(particle.seed + generation * 37, 7);
    const shaftCross = unit(particle.seed + generation * 37, 8) - .5;
    const x = variant === 'standard'
      ? 30 + shaftT * 53 + shaftCross * (22 + shaftT * 12)
      : 30 + shaftT * 57 + shaftCross * (22 + shaftT * 12);
    const y = variant === 'standard'
      ? 43 + shaftT * 35 + shaftCross * 10
      : 46 + shaftT * 26 + shaftCross * 10;
    const direction = unit(particle.seed + generation * 37, 9) > .5 ? 1 : -1;
    const wanderX = Math.sin((motionAge * (1.08 + unit(particle.seed, 10) * .34) + particle.phase) * Math.PI * 2) * particle.wobble + Math.sin((motionAge * 2.43 + particle.phase * 1.71) * Math.PI * 2) * particle.wobble * .34;
    const wanderY = Math.cos((motionAge * (.91 + unit(particle.seed, 11) * .39) + particle.phase * .63) * Math.PI * 2) * particle.wobble * .58 + Math.sin((motionAge * 2.16 + particle.phase * 1.37) * Math.PI * 2) * particle.wobble * .22;
    const drift = (Math.sin(motionAge * Math.PI) * .68 + Math.sin(motionAge * Math.PI * 2 + particle.phase) * .15) * (particle.kind === 'firefly' ? 1.16 : 1);
    const lifecycle = particle.kind === 'firefly'
      ? interpolate(age, [0, .07, .19, .58, .72, .86, 1], [.28, .66, 1, .92, .58, 0, 0], {easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      : interpolate(age, [0, .12, .27, .56, .68, .8, 1], [0, 0, .78, 1, .72, 0, 0], {easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    const luminance = .72 + Math.sin((age * (1.31 + unit(particle.seed, 12) * .38) + particle.phase * 1.43) * Math.PI * 2) * .15 + Math.sin((age * 3.17 + particle.phase * .71) * Math.PI * 2) * .07;
    const fireflyPulse = particle.kind === 'firefly' ? .84 + Math.max(0, Math.sin((age * 2.2 + particle.phase) * Math.PI * 2)) * .42 : 1;
    const color = particle.kind === 'dust' ? '#fff5d6' : particle.kind === 'glow' ? '#ffe5a5' : '#fff0ba';
    const halo = particle.kind === 'firefly' ? `0 0 ${particle.size * 4.1}px rgba(255,210,113,.66), 0 0 ${particle.size * 1.3}px rgba(255,247,205,.88)` : particle.kind === 'glow' ? `0 0 ${particle.size * 3.2}px rgba(255,218,143,.52)` : `0 0 ${particle.size * 1.6}px rgba(255,239,191,.28)`;
    return <div key={index} style={{position: 'absolute', left: `${x}%`, top: `${y}%`, width: particle.size * 2.2, height: particle.size * 2.2, borderRadius: '50%', background: color, opacity: particle.peak * lifecycle * luminance * fireflyPulse, translate: `${direction * drift * particle.driftX + wanderX}px ${-drift * particle.driftY + wanderY}px`, filter: particle.kind === 'firefly' ? 'blur(.22px)' : particle.kind === 'glow' ? 'blur(.1px)' : undefined, boxShadow: halo}}/>;
  })}
</>;

// These 20 accents guarantee immediate, phone-readable activity in the
// sunlit air. They keep the same curved drift language as the field motes,
// but maintain a bright core and halo through their individual lifetimes.
const heroMotes = [[17,34,5,.06,3],[24,42,4,.19,2],[31,49,5,.34,4],[39,55,4,.48,3],[47,61,5,.63,2],[55,48,4,.77,4],[61,55,5,.11,3],[68,59,4,.26,2],[29,64,5,.42,4],[44,37,4,.58,3],[52,43,5,.71,2],[63,66,4,.87,4],[14,47,4,.15,2],[21,57,5,.31,3],[27,38,4,.44,4],[35,62,5,.54,2],[42,47,4,.68,3],[50,65,5,.24,4],[58,40,4,.39,2],[70,53,5,.61,3]] as const;
const HeroMotes = ({variant, frame, fps}: {variant: Variant; frame: number; fps: number}) => <>
  {heroMotes.map(([, , size, phase, cycles], index) => {
    // Keep each mote's Candidate F phase/size/motion but register the bright
    // accents to the rebuilt shaft instead of a broad room-sized field.
    const t = (index + .5) / heroMotes.length;
    const cross = ((index * 37) % 7 - 3) * .022;
    const x = variant === 'standard' ? 30 + t * 53 + cross * 180 : 30 + t * 57 + cross * 180;
    const y = variant === 'standard' ? 43 + t * 35 - cross * 58 : 46 + t * 26 - cross * 58;
    const progress = (((frame / (fps * LOOP_SECONDS)) * cycles) + phase) % 1;
    const motionProgress = Math.min(1, progress * 1.2);
    const arc = Math.sin(motionProgress * Math.PI) * 7 + Math.sin((motionProgress * 2.2 + phase) * Math.PI * 2) * 2.4;
    const lift = -Math.sin(motionProgress * Math.PI) * 5 + Math.cos((motionProgress * 1.7 + phase) * Math.PI * 2) * 1.8;
    const opacity = interpolate(progress, [0, .11, .25, .53, .67, .8, 1], [0, 0, .78, 1, .72, 0, 0], {easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    const glow = .86 + Math.sin((progress * 1.9 + phase * 1.6) * Math.PI * 2) * .14;
    const accentSize = size === 5 ? 4.4 : size;
    return <div key={index} style={{position: 'absolute', left: `${x}%`, top: `${y}%`, width: accentSize * 2.25, height: accentSize * 2.25, borderRadius: '50%', background: index % 3 === 0 ? '#fff8d2' : '#ffe8a5', opacity: opacity * glow, translate: `${arc}px ${lift}px`, boxShadow: `0 0 ${accentSize * 4.2}px rgba(255,210,108,.74), 0 0 ${accentSize * 1.4}px rgba(255,250,214,.92)`}}/>;
  })}
</>;

// A continuous, directional sunlight field. The path intentionally begins well
// outside canvas, travels through the painted window, and fades beyond the floor
// so neither end of the SVG primitive can read as a visible light-layer cap.
// Its only animated property is energy; source, direction, and breadth are fixed.
const WindowRegisteredSunlight = ({variant, level, width, height}: {variant: Variant; level: number; width: number; height: number}) => {
  const geometry = variant === 'standard'
    ? {
        aperture: 'M 96 936 L 96 335 C 96 194 172 135 229 135 C 287 135 333 194 333 335 L 333 936 Z',
        // Candidate J's 40.7-degree window-to-floor axis, extended well beyond
        // both visible ends. The central section is deliberately broad, not cone-shaped.
        lightPath: 'M -360 334 C -165 502 24 668 220 835 C 450 1030 675 1235 900 1420 C 1088 1580 1225 1700 1370 1825',
        floorAxis: 'M 410 1000 L 955 1465',
        gradient: {x1: -360, y1: 334, x2: 1370, y2: 1825},
      }
    : {
        aperture: 'M 94 1260 L 94 590 C 94 430 174 370 230 370 C 292 370 335 431 335 590 L 335 1260 Z',
        // Same Candidate J direction in the tall composition, with a longer
        // outside continuation so the window never reads as a layer endpoint.
        lightPath: 'M -420 535 C -190 728 16 918 220 1100 C 450 1300 680 1510 920 1720 C 1100 1880 1235 2000 1370 2115',
        floorAxis: 'M 425 1275 L 980 1745',
        gradient: {x1: -420, y1: 535, x2: 1370, y2: 2115},
      };
  const id = `portrait-window-${variant}`;
  return <svg viewBox={`0 0 ${width} ${height}`} style={{...full(width, height), pointerEvents: 'none', mixBlendMode: 'screen'}} aria-label="window-registered fixed sunlight">
    <defs>
      <clipPath id={`${id}-aperture`}><path d={geometry.aperture} /></clipPath>
      <linearGradient id={`${id}-longitudinal`} gradientUnits="userSpaceOnUse" x1={geometry.gradient.x1} y1={geometry.gradient.y1} x2={geometry.gradient.x2} y2={geometry.gradient.y2}>
        <stop offset="0%" stopColor="#fff8de" stopOpacity="0" />
        <stop offset="17%" stopColor="#fff8de" stopOpacity=".015" />
        <stop offset="29%" stopColor="#fff4cb" stopOpacity=".36" />
        <stop offset="43%" stopColor="#fff1bd" stopOpacity=".78" />
        <stop offset="66%" stopColor="#ffebad" stopOpacity=".54" />
        <stop offset="84%" stopColor="#ffe2a0" stopOpacity=".12" />
        <stop offset="100%" stopColor="#ffe0a0" stopOpacity="0" />
      </linearGradient>
      <filter id={`${id}-haze`} x="-55%" y="-32%" width="210%" height="164%"><feGaussianBlur stdDeviation="42" /></filter>
      <filter id={`${id}-body`} x="-45%" y="-26%" width="190%" height="152%"><feGaussianBlur stdDeviation="22" /></filter>
      <filter id={`${id}-inner`} x="-35%" y="-20%" width="170%" height="140%"><feGaussianBlur stdDeviation="10" /></filter>
    </defs>
    {/* Outside continuation is visible only through real glass; it has no hard source cap. */}
    <g clipPath={`url(#${id}-aperture)`}>
      <path d={geometry.lightPath} fill="none" stroke={`url(#${id}-longitudinal)`} strokeWidth="370" strokeLinecap="round" opacity={level * .075} filter={`url(#${id}-haze)`} />
      <path d={geometry.lightPath} fill="none" stroke={`url(#${id}-longitudinal)`} strokeWidth="260" strokeLinecap="round" opacity={level * .13} filter={`url(#${id}-body)`} />
      <path d={geometry.lightPath} fill="none" stroke={`url(#${id}-longitudinal)`} strokeWidth="156" strokeLinecap="round" opacity={level * .20} filter={`url(#${id}-inner)`} />
    </g>
    {/* Three strongly blurred widths create transverse edge-to-centre falloff,
        while the user-space gradient provides source and deep-room falloff. */}
    <path d={geometry.lightPath} fill="none" stroke={`url(#${id}-longitudinal)`} strokeWidth="370" strokeLinecap="round" opacity={level * .075} filter={`url(#${id}-haze)`} />
    <path d={geometry.lightPath} fill="none" stroke={`url(#${id}-longitudinal)`} strokeWidth="260" strokeLinecap="round" opacity={level * .13} filter={`url(#${id}-body)`} />
    <path d={geometry.lightPath} fill="none" stroke={`url(#${id}-longitudinal)`} strokeWidth="156" strokeLinecap="round" opacity={level * .20} filter={`url(#${id}-inner)`} />
    {SUNLIGHT_DEBUG && <>
      <path d={geometry.aperture} fill="none" stroke="#30d9ff" strokeWidth="7" strokeDasharray="18 12" opacity=".92" />
      <path d={geometry.lightPath} fill="none" stroke="#3cff94" strokeWidth="370" opacity=".12" />
      <path d={geometry.lightPath} fill="none" stroke="#a24cff" strokeWidth="260" opacity=".18" />
      <path d={geometry.lightPath} fill="none" stroke="#ffd34f" strokeWidth="156" opacity=".25" />
      <path d={geometry.lightPath} fill="none" stroke="#3cff94" strokeWidth="7" strokeDasharray="20 12" />
      <path d={geometry.floorAxis} fill="none" stroke="#ff4fb1" strokeWidth="8" strokeDasharray="18 12" />
    </>}
  </svg>;
};

// Portrait counterpart of the approved landscape steam: four staggered,
// blurred cubic ribbons.  The source-space cup anchors differ between the two
// portrait crops, so every wisp stays registered to the actual cup opening.
const CoffeeSteam = ({variant, frame, fps, width, height}: {variant: Variant; frame: number; fps: number; width: number; height: number}) => {
  const cup = variant === 'standard'
    ? {x: 116, y: 1448, rise: 145, width: 8.2}
    : {x: 128, y: 1748, rise: 158, width: 9.0};
  const ribbons = [
    {phase: .03, cycles: 6, side: -1, offset: -10},
    {phase: .27, cycles: 7, side: 1, offset: -3},
    {phase: .51, cycles: 6, side: -1, offset: 5},
    {phase: .76, cycles: 7, side: 1, offset: 11},
  ] as const;
  return <svg viewBox={`0 0 ${width} ${height}`} style={{...full(width, height), pointerEvents: 'none'}} aria-label="curved rising coffee steam">
    <defs>
      <linearGradient id={`portrait-steam-${variant}`} x1="0" y1={cup.y} x2="0" y2={cup.y - cup.rise} gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#fff1d7" stopOpacity=".92" />
        <stop offset="35%" stopColor="#fff1d7" stopOpacity=".58" />
        <stop offset="72%" stopColor="#fff1d7" stopOpacity=".16" />
        <stop offset="100%" stopColor="#fff1d7" stopOpacity="0" />
      </linearGradient>
      {ribbons.map((ribbon, index) => <filter key={index} id={`portrait-steam-soft-${variant}-${index}`} x="-85%" y="-55%" width="270%" height="220%"><feGaussianBlur stdDeviation={1.1 + index * .42} /></filter>)}
    </defs>
    {ribbons.map((ribbon, index) => {
      const p = (((frame / (fps * LOOP_SECONDS)) * ribbon.cycles) + ribbon.phase) % 1;
      const startX = cup.x + ribbon.offset;
      const path = `M ${startX} ${cup.y} C ${startX + ribbon.side * 20} ${cup.y - cup.rise * .18} ${startX - ribbon.side * 25} ${cup.y - cup.rise * .47} ${startX + ribbon.side * 8} ${cup.y - cup.rise * .66} C ${startX + ribbon.side * 34} ${cup.y - cup.rise * .82} ${startX - ribbon.side * 28} ${cup.y - cup.rise * .93} ${startX + ribbon.side * 13} ${cup.y - cup.rise}`;
      const rise = interpolate(p, [0, .24, .68, 1], [0, -5, -23, -36], {easing: Easing.inOut(Easing.sin)});
      const drift = interpolate(p, [0, .25, .57, .8, 1], [0, ribbon.side * 5, ribbon.side * -7, ribbon.side * 4, ribbon.side * -2], {easing: Easing.inOut(Easing.sin)});
      const expansion = interpolate(p, [0, .42, 1], [1, 1.17, 1.36], {easing: Easing.inOut(Easing.cubic)});
      const opacity = interpolate(p, [0, .1, .55, .82, 1], [.16, .31, .19, .07, 0], {easing: Easing.inOut(Easing.cubic)});
      const transform = `translate(${drift} ${rise}) translate(${cup.x} ${cup.y}) scale(${expansion} 1) translate(${-cup.x} ${-cup.y})`;
      return <path key={index} d={path} fill="none" stroke={`url(#portrait-steam-${variant})`} strokeWidth={cup.width} strokeLinecap="round" opacity={opacity} transform={transform} filter={`url(#portrait-steam-soft-${variant}-${index})`} />;
    })}
  </svg>;
};

const PendantLamp = ({variant, level}: {variant: Variant; level: number}) => {
  // These are the painted bulb centres and shade centres measured in the two
  // portrait source images. Keeping every overlay in this coordinate system
  // locks the breathing light to the illustrated lamp rather than a nearby area.
  const lamp = variant === 'standard'
    ? {bulbX: 665, bulbY: 500, shadeX: 665, shadeY: 447}
    : {bulbX: 674, bulbY: 765, shadeX: 674, shadeY: 713};
  return <>
    <div style={{position: 'absolute', left: lamp.bulbX - 58, top: lamp.bulbY - 60, width: 116, height: 120, pointerEvents: 'none', transformOrigin: '50% 50%', scale: `${.93 + level * .14}`, background: 'radial-gradient(ellipse at 50% 50%, rgba(255,252,214,.98), rgba(255,211,112,.72) 34%, rgba(255,169,56,0) 74%)', opacity: .30 + level * .76, mixBlendMode: 'screen'}}/>
    <div style={{position: 'absolute', left: lamp.shadeX - 116, top: lamp.shadeY - 63, width: 232, height: 142, pointerEvents: 'none', transformOrigin: '50% 62%', scale: `${.96 + level * .075}`, background: 'radial-gradient(ellipse 50% 56% at 50% 64%, rgba(255,234,166,.64), rgba(255,186,77,.30) 44%, rgba(255,168,72,0) 100%)', opacity: .14 + level * .52, mixBlendMode: 'screen'}}/>
    <div style={{position: 'absolute', left: lamp.bulbX - 190, top: lamp.bulbY - 145, width: 380, height: 280, pointerEvents: 'none', transformOrigin: '50% 52%', scale: `${.96 + level * .09}`, background: 'radial-gradient(ellipse 42% 38% at 50% 52%, rgba(255,211,120,.34), rgba(255,174,70,.12) 48%, rgba(255,166,55,0) 100%)', opacity: .07 + level * .34, mixBlendMode: 'screen'}}/>
  </>;
};

const PortraitAmbient = ({variant}: {variant: Variant}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const assetRoot = `assets/ui/background/portrait/${variant}`;
  const base = variant === 'standard' ? 'open-link-start-portrait-9x16.png' : 'open-link-start-portrait-20x9.png';
  const leaves = variant === 'standard' ? 7 : 5;
  const canvas = full(width, height);
  const light = organicLight(frame, fps);
  const floorLight = organicLight((frame + fps * (LOOP_SECONDS - .32)) % (fps * LOOP_SECONDS), fps);
  const floor = 1 + (floorLight - 1.35) * .47;
  const outsideLight = organicLight((frame + fps * .16) % (fps * LOOP_SECONDS), fps);
  const outside = 1 + (outsideLight - 1.35) * .245;
  const cat = catBreath(frame, fps);
  const lamp = lampBreath(frame, fps);

  return <AbsoluteFill style={{background: '#5d3516', overflow: 'hidden'}}>
    <Img src={staticFile(`${assetRoot}/${base}`)} style={canvas}/>
    <Img src={staticFile(`${assetRoot}/outside.png`)} style={{...canvas, filter: `hue-rotate(${-3 + (outsideLight - 1.35) * 7}deg) saturate(${1 + (outsideLight - 1.35) * .11}) brightness(${outside})`}}/>
    <Img src={staticFile(`${assetRoot}/gd.png`)} style={{...canvas, filter: `brightness(${floor}) contrast(${1 + (floor - 1) * .48}) saturate(${1 + (floor - 1) * .42})`}}/>
    <WindowRegisteredSunlight variant={variant} level={light} width={width} height={height}/>
    <PendantLamp variant={variant} level={lamp}/>
    <AmbientParticles variant={variant} frame={frame} fps={fps}/>
    <HeroMotes variant={variant} frame={frame} fps={fps}/>
    <CoffeeSteam variant={variant} frame={frame} fps={fps} width={width} height={height}/>
    {Array.from({length: leaves}, (_, index) => { const leaf = leafConfig[variant][index]!; const p = leafMicroEvent(frame, fps, leaf.repeats, leaf.phase); return <Img key={index} src={staticFile(`${assetRoot}/leaf${index + 1}.png`)} style={{...canvas, transformOrigin: leaf.origin, rotate: `${p * leaf.rotate}deg`}}/>; })}
    <Img src={staticFile(`${assetRoot}/cat.png`)} style={{...canvas, transformOrigin: variant === 'standard' ? '90% 44%' : '80% 45.2%', scale: `${1 + cat * .011} ${1 + cat * .016}`}}/>
    <Img src={staticFile(`${assetRoot}/cat.png`)} style={{...canvas, transformOrigin: variant === 'standard' ? '90% 43%' : '80% 41%', scale: `${1 + cat * .052} ${1 + cat * .095}`, WebkitMaskImage: variant === 'standard' ? 'radial-gradient(ellipse 20% 9% at 90% 43%, #000 45%, transparent 79%)' : 'radial-gradient(ellipse 17% 8% at 80% 41%, #000 45%, transparent 79%)', maskImage: variant === 'standard' ? 'radial-gradient(ellipse 20% 9% at 90% 43%, #000 45%, transparent 79%)' : 'radial-gradient(ellipse 17% 8% at 80% 41%, #000 45%, transparent 79%)'}}/>
    <Img src={staticFile(`${assetRoot}/cat.png`)} style={{...canvas, transformOrigin: variant === 'standard' ? '93% 46%' : '84% 43%', scale: `${1 + cat * .035} ${1 + cat * .07}`, WebkitMaskImage: variant === 'standard' ? 'radial-gradient(ellipse 16% 6.5% at 93% 46%, #000 42%, transparent 78%)' : 'radial-gradient(ellipse 14% 5.5% at 84% 43%, #000 42%, transparent 78%)', maskImage: variant === 'standard' ? 'radial-gradient(ellipse 16% 6.5% at 93% 46%, #000 42%, transparent 78%)' : 'radial-gradient(ellipse 14% 5.5% at 84% 43%, #000 42%, transparent 78%)'}}/>
  </AbsoluteFill>;
};

export const OpenLinkStartPortrait9x16 = () => <PortraitAmbient variant="standard"/>;
export const OpenLinkStartPortrait20x9 = () => <PortraitAmbient variant="tall"/>;
