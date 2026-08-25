import React from 'react';
import {Composition} from 'remotion';
import {CatStrongerFaster, FullMotionRefinementPreview, GroundStrongerLight, PlantsSmoothMotion} from './MotionRefinement';

const composition = (id: string, component: React.FC) => <Composition id={id} component={component} durationInFrames={25 * 30} fps={30} width={1672} height={941} />;

export const MotionRefinementRoot = () => <>
  {composition('CatStrongerFaster', CatStrongerFaster)}
  {composition('GroundStrongerLight', GroundStrongerLight)}
  {composition('PlantsSmoothMotion', PlantsSmoothMotion)}
  {composition('FullMotionRefinementPreview', FullMotionRefinementPreview)}
</>;
