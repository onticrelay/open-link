// All developer DOM and event wiring is opt-in, including local development.
// Production Android asset builds do not set this flag, so no developer UI ships.
export const DEV_TOOLS = import.meta.env.VITE_OPEN_LINK_DEV_TOOLS === '1';
