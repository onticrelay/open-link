import React from 'react';
import {Composition} from 'remotion';
import {DustDensityPreview, DustOnlyDense} from './DustDensity';

const DustAMedium = () => <DustDensityPreview density="medium" full={false} />;
const DustBDense = () => <DustDensityPreview density="dense" full={false} />;
const DustCStrongProof = () => <DustDensityPreview density="strong" full={false} />;
const FullAMedium = () => <DustDensityPreview density="medium" full />;
const FullBDense = () => <DustDensityPreview density="dense" full />;
const FullCStrongProof = () => <DustDensityPreview density="strong" full />;

const composition = (id: string, component: React.FC) => <Composition id={id} component={component} durationInFrames={25 * 30} fps={30} width={1672} height={941} />;

export const DustDensityRoot = () => <>
  {composition('DustAMedium', DustAMedium)}
  {composition('DustBDense', DustBDense)}
  {composition('DustCStrongProof', DustCStrongProof)}
  {composition('FullAMedium', FullAMedium)}
  {composition('FullBDense', FullBDense)}
  {composition('FullCStrongProof', FullCStrongProof)}
  {composition('DustOnlyBDense', DustOnlyDense)}
</>;
