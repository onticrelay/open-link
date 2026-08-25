import React from 'react';
import {Composition} from 'remotion';
import {CatStaggeredOnly, FullLifeLightPreview, LampBreathingOnly, SecondaryBeamOnly} from './LifeLightRestoration';

const composition = (id: string, component: React.FC) => <Composition id={id} component={component} durationInFrames={25 * 30} fps={30} width={1672} height={941} />;
export const LifeLightRestorationRoot = () => <>
  {composition('CatStaggeredOnly', CatStaggeredOnly)}
  {composition('LampBreathingOnly', LampBreathingOnly)}
  {composition('SecondaryBeamOnly', SecondaryBeamOnly)}
  {composition('FullLifeLightPreview', FullLifeLightPreview)}
</>;
