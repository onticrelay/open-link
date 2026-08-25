import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {FullLifeLightPreview} from '../phase-9-3-life-light-restoration/LifeLightRestoration';

const PING_PONG = [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1] as const;

type Point = {x: number; y: number};
type CreatureName = 'butterfly-a' | 'butterfly-b' | 'butterfly-c' | 'bee-a' | 'bee-b';
type CreatureProps = {
  name: CreatureName;
  start: number;
  end: number;
  wingFps: number;
  size: number;
  opacity: number;
  blur: number;
  anchorCorrections: readonly Point[];
  path: (progress: number) => Point;
  brightness?: (progress: number) => number;
  maxRotation: number;
};

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

const cubic = (a: number, b: number, c: number, d: number, t: number) => {
  const mt = 1 - t;
  return mt * mt * mt * a + 3 * mt * mt * t * b + 3 * mt * t * t * c + t * t * t * d;
};

const bezier = (p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point => ({
  x: cubic(p0.x, p1.x, p2.x, p3.x, t),
  y: cubic(p0.y, p1.y, p2.y, p3.y, t),
});

const segmentedBezier = (segments: readonly [Point, Point, Point, Point][], progress: number) => {
  const scaled = clamp01(progress) * segments.length;
  const index = Math.min(segments.length - 1, Math.floor(scaled));
  const segment = segments[index]!;
  return bezier(segment[0], segment[1], segment[2], segment[3], scaled - index);
};

const BUTTERFLY_A_PATH: readonly [Point, Point, Point, Point][] = [
  [{x: 40, y: 357}, {x: 145, y: 326}, {x: 235, y: 388}, {x: 324, y: 352}],
  [{x: 324, y: 352}, {x: 420, y: 315}, {x: 477, y: 405}, {x: 563, y: 377}],
  [{x: 563, y: 377}, {x: 642, y: 353}, {x: 705, y: 418}, {x: 764, y: 386}],
];

const butterflyAPath = (p: number) => {
  const eased = p < 0.42 ? 0.48 * Math.pow(p / 0.42, 0.88) : 0.48 + 0.52 * Math.pow((p - 0.42) / 0.58, 1.08);
  const base = segmentedBezier(BUTTERFLY_A_PATH, eased);
  return {x: base.x, y: base.y + Math.sin(p * Math.PI * 5.2 + 0.4) * 8};
};

const butterflyBPath = (p: number) => {
  if (p < 0.22) return bezier({x: 338, y: 400}, {x: 380, y: 377}, {x: 420, y: 394}, {x: 438, y: 431}, p / 0.22);
  if (p < 0.66) {
    const angle = ((p - 0.22) / 0.44) * Math.PI * 2 - Math.PI / 2;
    return {x: 415 + Math.cos(angle) * 40, y: 426 + Math.sin(angle) * 31};
  }
  return bezier({x: 415, y: 395}, {x: 372, y: 414}, {x: 302, y: 379}, {x: 246, y: 333}, (p - 0.66) / 0.34);
};

const butterflyCPath = (p: number) => {
  const base = bezier({x: 28, y: 238}, {x: 122, y: 215}, {x: 208, y: 281}, {x: 314, y: 246}, p);
  return {x: base.x, y: base.y + Math.sin(p * Math.PI * 3.4) * 5};
};

const beeAPath = (p: number) => {
  if (p < 0.2) return bezier({x: 267, y: 468}, {x: 292, y: 445}, {x: 314, y: 450}, {x: 330, y: 461}, p / 0.2);
  if (p < 0.42) {
    const t = (p - 0.2) / 0.22;
    return {x: 330 + Math.sin(t * Math.PI * 4) * 15, y: 461 + Math.sin(t * Math.PI * 8) * 8};
  }
  if (p < 0.58) return bezier({x: 330, y: 461}, {x: 349, y: 443}, {x: 365, y: 428}, {x: 382, y: 436}, (p - 0.42) / 0.16);
  if (p < 0.82) {
    const t = (p - 0.58) / 0.24;
    return {x: 382 + Math.sin(t * Math.PI * 4) * 12, y: 436 + Math.sin(t * Math.PI * 8) * 7};
  }
  return bezier({x: 382, y: 436}, {x: 402, y: 423}, {x: 433, y: 434}, {x: 462, y: 405}, (p - 0.82) / 0.18);
};

const beeBPath = (p: number) => {
  if (p < 0.24) return bezier({x: 1668, y: 539}, {x: 1605, y: 520}, {x: 1574, y: 550}, {x: 1548, y: 566}, p / 0.24);
  if (p < 0.73) {
    const t = (p - 0.24) / 0.49;
    return {x: 1548 + Math.sin(t * Math.PI * 6) * 17, y: 566 + Math.sin(t * Math.PI * 12) * 10};
  }
  return bezier({x: 1548, y: 566}, {x: 1580, y: 540}, {x: 1620, y: 531}, {x: 1670, y: 514}, (p - 0.73) / 0.27);
};

const Creature = ({name, start, end, wingFps, size, opacity, blur, anchorCorrections, path, brightness = () => 1, maxRotation}: CreatureProps) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const startFrame = start * fps;
  const endFrame = end * fps;
  if (frame < startFrame || frame >= endFrame) return null;

  const localSeconds = (frame - startFrame) / fps;
  const progress = clamp01((frame - startFrame) / (endFrame - startFrame));
  const wingIndex = Math.floor(localSeconds * wingFps) % PING_PONG.length;
  const assetFrame = PING_PONG[wingIndex]!;
  const correction = anchorCorrections[assetFrame - 1]!;
  const position = path(progress);
  const before = path(clamp01(progress - 0.002));
  const after = path(clamp01(progress + 0.002));
  const heading = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
  const rotation = Math.max(-maxRotation, Math.min(maxRotation, heading));
  const visibility = interpolate(progress, [0, 0.045, 0.93, 1], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return <Img
    src={staticFile(`assets/animation/flying-creatures/${name}/frame-${String(assetFrame).padStart(2, '0')}.png`)}
    style={{
      position: 'absolute',
      left: position.x - size / 2 + correction.x,
      top: position.y - size / 2 + correction.y,
      width: size,
      height: size,
      opacity: opacity * visibility,
      filter: `blur(${blur}px) brightness(${brightness(progress)})`,
      rotate: `${rotation}deg`,
      transformOrigin: '50% 50%',
    }}
  />;
};

const butterflyACorrections = [
  {x: -0.20, y: 0.80}, {x: 0.27, y: -0.64}, {x: 0.24, y: -0.47},
  {x: 0.29, y: 0.54}, {x: -0.13, y: -1.23}, {x: 0.32, y: -0.80},
];
const butterflyBCorrections = [
  {x: -0.48, y: 0.36}, {x: 0.34, y: -0.42}, {x: -0.16, y: -0.18},
  {x: 0.18, y: 0.51}, {x: 0.10, y: -0.37}, {x: -0.29, y: 0.10},
];
const butterflyCCorrections = [
  {x: -0.42, y: -0.48}, {x: 0.11, y: -1.89}, {x: 0.25, y: -0.59},
  {x: -0.38, y: 0.60}, {x: 0.17, y: 0.62}, {x: 0.30, y: 0.55},
];
const beeACorrections = [
  {x: 0.00, y: 0.27}, {x: 0.27, y: -0.36}, {x: 0.29, y: 0.23},
  {x: -0.07, y: -0.17}, {x: 0.19, y: -0.20}, {x: -0.36, y: 0.23},
];
const beeBCorrections = [
  {x: 0.09, y: 0.02}, {x: -0.08, y: -0.50}, {x: 0.62, y: -0.29},
  {x: 0.10, y: 0.50}, {x: -0.46, y: -0.02}, {x: -0.27, y: 0.23},
];

const ButterflyA = () => <Creature name="butterfly-a" start={4} end={12} wingFps={12} size={55} opacity={1} blur={0} anchorCorrections={butterflyACorrections} path={butterflyAPath} brightness={(p) => 1 + 0.06 * Math.sin(Math.PI * clamp01((p - 0.18) / 0.66))} maxRotation={15} />;
const ButterflyB = () => <Creature name="butterfly-b" start={12.4} end={18.2} wingFps={13} size={40} opacity={0.95} blur={0.15} anchorCorrections={butterflyBCorrections} path={butterflyBPath} brightness={(p) => 1 + 0.06 * Math.sin(Math.PI * clamp01((p - 0.08) / 0.82))} maxRotation={15} />;
const ButterflyC = () => <Creature name="butterfly-c" start={20} end={25} wingFps={11} size={25} opacity={0.9} blur={0.35} anchorCorrections={butterflyCCorrections} path={butterflyCPath} brightness={(p) => 1 + 0.06 * Math.sin(Math.PI * p)} maxRotation={12} />;
const BeeA = () => <Creature name="bee-a" start={10.2} end={14.8} wingFps={18} size={39} opacity={1} blur={0} anchorCorrections={beeACorrections} path={beeAPath} maxRotation={13} />;
const BeeB = () => <Creature name="bee-b" start={17.1} end={21.2} wingFps={19} size={34} opacity={0.96} blur={0.12} anchorCorrections={beeBCorrections} path={beeBPath} maxRotation={13} />;

const AdditivePreview = ({children}: {children: React.ReactNode}) => <AbsoluteFill style={{overflow: 'hidden'}}>
  <FullLifeLightPreview />
  <AbsoluteFill style={{pointerEvents: 'none'}}>{children}</AbsoluteFill>
</AbsoluteFill>;

export const ButterflyAOnly = () => <AdditivePreview><ButterflyA /></AdditivePreview>;
export const ButterflyBOnly = () => <AdditivePreview><ButterflyB /></AdditivePreview>;
export const ButterflyCOnly = () => <AdditivePreview><ButterflyC /></AdditivePreview>;
export const BeeAOnly = () => <AdditivePreview><BeeA /></AdditivePreview>;
export const BeeBOnly = () => <AdditivePreview><BeeB /></AdditivePreview>;
export const FullFlyingCreaturesPreview = () => <AdditivePreview>
  <ButterflyA />
  <BeeA />
  <ButterflyB />
  <BeeB />
  <ButterflyC />
</AdditivePreview>;
