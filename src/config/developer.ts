// All developer DOM and event wiring is opt-in, including local development.
// Production Android asset builds do not set this flag, so no developer UI ships.
export function developerToolsEnabled(flag: string | undefined): boolean { return flag === '1'; }

export const DEV_TOOLS = developerToolsEnabled(import.meta.env.VITE_OPEN_LINK_DEV_TOOLS);
