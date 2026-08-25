import React from 'react';
import {Composition} from 'remotion';
import {
  BeeAOnly,
  BeeBOnly,
  ButterflyAOnly,
  ButterflyBOnly,
  ButterflyCOnly,
  FullFlyingCreaturesPreview,
} from './FlyingCreatures';

const composition = (id: string, component: React.FC) => (
  <Composition id={id} component={component} durationInFrames={25 * 30} fps={30} width={1672} height={941} />
);

export const FlyingCreaturesRoot = () => <>
  {composition('ButterflyA', ButterflyAOnly)}
  {composition('ButterflyB', ButterflyBOnly)}
  {composition('ButterflyC', ButterflyCOnly)}
  {composition('BeeA', BeeAOnly)}
  {composition('BeeB', BeeBOnly)}
  {composition('FullFlyingCreaturesPreview', FullFlyingCreaturesPreview)}
</>;
