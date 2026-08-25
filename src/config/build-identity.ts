export const APPLICATION_IDENTIFIER = 'Open-Link';
export const PHASE_IDENTIFIER = 'Release';
export const BUILD_IDENTIFIER = 'open-link-1.0.0';
export const CACHE_VERIFICATION_TOKEN = 'release-1.0.0';

export function cacheVerificationStatus(search: string): 'MATCH' | 'MISSING' | 'MISMATCH' {
  const token = new URLSearchParams(search).get('build');
  if (!token) return 'MISSING';
  return token === CACHE_VERIFICATION_TOKEN ? 'MATCH' : 'MISMATCH';
}
