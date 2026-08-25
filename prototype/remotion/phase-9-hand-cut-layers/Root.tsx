import React from 'react';
import {Composition} from 'remotion';
import {CatBreathingOnly, FullHandCutAnimationPreview, GroundLightOnly, OutsideAtmosphereOnly, PlantWindOnly, StaticAlignment} from './HandCutLayers';

const composition = (id: string, component: React.FC) => <Composition id={id} component={component} durationInFrames={25 * 30} fps={30} width={1672} height={941} />;

export const HandCutLayersRoot = () => <>
  {composition('StaticAlignment', StaticAlignment)}
  {composition('CatBreathingOnly', CatBreathingOnly)}
  {composition('PlantWindOnly', PlantWindOnly)}
  {composition('GroundLightOnly', GroundLightOnly)}
  {composition('OutsideAtmosphereOnly', OutsideAtmosphereOnly)}
  {composition('FullHandCutAnimationPreview', FullHandCutAnimationPreview)}
</>;
