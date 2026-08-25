export const ANDROID_PHONE_LOGICAL_VIEWPORTS = [
  { name: '360x720', width: 360, height: 720, top: 24, bottom: 24 },
  { name: '360x800', width: 360, height: 800, top: 24, bottom: 24 },
  { name: '375x812', width: 375, height: 812, top: 24, bottom: 24 },
  { name: '390x844', width: 390, height: 844, top: 28, bottom: 24 },
  { name: '412x915', width: 412, height: 915, top: 28, bottom: 28 },
  { name: '432x960', width: 432, height: 960, top: 32, bottom: 28 },
] as const;

export type AndroidPhoneViewport = typeof ANDROID_PHONE_LOGICAL_VIEWPORTS[number];
