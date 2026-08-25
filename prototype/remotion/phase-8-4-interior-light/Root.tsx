import React from 'react';
import {Composition} from 'remotion';
import {Beam2Only, FullPreview, LampOnly} from './InteriorLight';

const composition = (id: string, component: React.FC) => <Composition id={id} component={component} durationInFrames={25 * 30} fps={30} width={1672} height={941} />;

export const InteriorLightRoot = () => <>
  {composition('FullPreview', FullPreview)}
  {composition('Beam2Only', Beam2Only)}
  {composition('LampOnly', LampOnly)}
</>;
