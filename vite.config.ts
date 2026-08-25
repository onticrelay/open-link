import { defineConfig } from 'vite';

export default defineConfig({
  base: process.env.OPEN_LINK_ANDROID === '1' ? '/web/' : '/games/open-link/',
});
