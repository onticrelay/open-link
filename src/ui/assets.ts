import journalOpen from '../../art/ui/assets/png/journal-open-v1.png';
import panelPause from '../../art/ui/assets/png/panel-pause-v1.png';
import panelSettings from '../../art/ui/assets/png/panel-settings-v1.png';
import panelVictory from '../../art/ui/assets/png/v.png';
import panelFailure from '../../art/ui/assets/png/loss.png';
import victoryStar from '../../art/ui/assets/png/star-v1.png';
import back from '../../art/ui/icons/navigation/back.svg';
import check from '../../art/ui/icons/common/check.svg';
import home from '../../art/ui/icons/navigation/home.svg';
import play from '../../art/ui/icons/navigation/play.svg';
import language from '../../art/ui/icons/settings/language.svg';
import music from '../../art/ui/icons/settings/music.svg';
import settings from '../../art/ui/icons/settings/settings.svg';
import sound from '../../art/ui/icons/settings/sound.svg';

const publicAsset = (path: string): string => `${import.meta.env.BASE_URL}${path}`;

/** Single import boundary for production UI art. */
const Assets = {
  branding: { openLinkLogo: publicAsset('assets/ui/branding/open-link-logo-v1.png') },
  backgrounds: {
    start: publicAsset('assets/ui/background/bg.png'),
    startAmbient: publicAsset('assets/ui/background/video/start-screen-ambient.mp4'),
    startAmbientPortraitStandard: publicAsset('assets/ui/background/video/start-screen-ambient-portrait-9x16.mp4'),
    startAmbientPortraitTall: publicAsset('assets/ui/background/video/start-screen-ambient-portrait-20x9.mp4'),
  },
  panels: { pause: panelPause, settings: panelSettings, journal: journalOpen, victory: panelVictory, failure: panelFailure },
  result: {
    victoryStar,
    failureHourglass: publicAsset('assets/ui/menu-system-v1/illustrations/failure-hourglass-384.png'),
    failureHourglassSrcSet: `${publicAsset('assets/ui/menu-system-v1/illustrations/failure-hourglass-256.png')} 256w, ${publicAsset('assets/ui/menu-system-v1/illustrations/failure-hourglass-384.png')} 384w, ${publicAsset('assets/ui/menu-system-v1/illustrations/failure-hourglass-512.png')} 512w`,
  },
  icons: { back, check, home, play, language, music, settings, sound },
} as const;

export default Assets;
