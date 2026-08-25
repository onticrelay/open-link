import React from 'react';
import {Composition} from 'remotion';
import {FullPreview, LeafShadowMaskPreview, LeafShadowOnly, SunlightEventOnly, SunlightEventResponsePreview} from './LeafShadowSunEvent';

const composition = (id: string, component: React.FC) => <Composition id={id} component={component} durationInFrames={25 * 30} fps={30} width={1672} height={941} />;

export const LeafShadowSunEventRoot = () => <>
  {composition('FullPreview', FullPreview)}
  {composition('LeafShadowOnly', LeafShadowOnly)}
  {composition('SunlightEventOnly', SunlightEventOnly)}
  {composition('LeafShadowMaskPreview', LeafShadowMaskPreview)}
  {composition('SunlightEventResponsePreview', SunlightEventResponsePreview)}
</>;
