import {Composition} from 'remotion';
import {StartBackgroundPrototype} from './StartBackgroundPrototype';
import {OpenLinkStartPortrait9x16, OpenLinkStartPortrait20x9} from './PortraitStartAmbient';

export const RemotionRoot = () => <>
  <Composition
    id="PrototypeStartBackground"
    component={StartBackgroundPrototype}
    durationInFrames={25 * 25}
    fps={25}
    width={1672}
    height={941}
  />
  <Composition id="OpenLinkStartPortrait9x16" component={OpenLinkStartPortrait9x16} durationInFrames={25 * 30} fps={30} width={1080} height={1920}/>
  <Composition id="OpenLinkStartPortrait20x9" component={OpenLinkStartPortrait20x9} durationInFrames={25 * 30} fps={30} width={1080} height={2400}/>
</>;
