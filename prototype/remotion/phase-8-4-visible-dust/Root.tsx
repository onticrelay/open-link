import React from 'react';
import {Composition} from 'remotion';
import {VisibleDustFullPreview, VisibleDustLightBackground, VisibleDustOnly} from './VisibleDust';

const composition = (id: string, component: React.FC) => <Composition id={id} component={component} durationInFrames={25 * 30} fps={30} width={1672} height={941} />;

export const VisibleDustRoot = () => <>
  {composition('VisibleDustFullPreview', VisibleDustFullPreview)}
  {composition('VisibleDustOnly', VisibleDustOnly)}
  {composition('VisibleDustLightBackground', VisibleDustLightBackground)}
</>;
