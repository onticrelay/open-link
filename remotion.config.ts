import {Config} from '@remotion/cli/config';

// This configuration belongs only to the Phase 01 visual prototype.
Config.setVideoImageFormat('jpeg');
Config.setStillImageFormat('png');
Config.setOverwriteOutput(true);
Config.setConcurrency(2);
Config.setPublicDir('prototype/remotion/public');
