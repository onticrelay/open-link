import React from 'react';
import {Composition} from 'remotion';
import {CatOnly, GroundOnly, OutsideOnly, PlantOnly, SteamOnly, VisibilityEnhancedPreview} from './VisibilityEnhancement';

const composition = (id: string, component: React.FC) => <Composition id={id} component={component} durationInFrames={25 * 30} fps={30} width={1672} height={941} />;

export const VisibilityEnhancementRoot = () => <>
  {composition('VisibilityEnhancedPreview', VisibilityEnhancedPreview)}
  {composition('SteamOnly', SteamOnly)}
  {composition('CatOnly', CatOnly)}
  {composition('PlantOnly', PlantOnly)}
  {composition('GroundOnly', GroundOnly)}
  {composition('OutsideOnly', OutsideOnly)}
</>;
