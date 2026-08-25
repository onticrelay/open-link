import React from 'react';
import {Composition} from 'remotion';
import {DustOnly, EnhancedAtmospherePreview, GlintsOnly, SteamOnly, SunlightOnly} from './AtmosphereEnhancement';

const composition = (id: string, component: React.FC) => <Composition id={id} component={component} durationInFrames={25 * 30} fps={30} width={1672} height={941} />;
export const AtmosphereEnhancementRoot = () => <>{composition('EnhancedAtmospherePreview', EnhancedAtmospherePreview)}{composition('SunlightOnly', SunlightOnly)}{composition('DustOnly', DustOnly)}{composition('GlintsOnly', GlintsOnly)}{composition('SteamOnly', SteamOnly)}</>;
